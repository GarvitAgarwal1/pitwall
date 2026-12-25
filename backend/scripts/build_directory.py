"""Build local boards, driver records and circuit maps from F1DB v2026.23.0.

Run with the f1db-csv.zip and tagged GitHub source zip as arguments.
Data and SVG paths © F1DB, CC BY 4.0. https://github.com/f1db/f1db
Paths restyled for Pitwall. Race counts include championship events only.
"""
import csv
import hashlib
import io
import json
import sys
from collections import Counter, defaultdict
from pathlib import Path
from xml.etree import ElementTree
from zipfile import ZipFile, ZIP_DEFLATED, ZipInfo

from build_history import SOURCE_HASH

ROOT = Path(__file__).resolve().parents[2]
DATA = ROOT / 'backend/app/data'
WEB = ROOT / 'frontend/src/data'
MAPS = ROOT / 'frontend/public/circuits/layouts'
IDS = dict(melbourne='albert_park', montreal='villeneuve', spielberg='red_bull_ring',
           austin='americas', lusail='losail', sirius='sochi')
IDS.update({'spa-francorchamps':'spa', 'mexico-city':'rodriguez', 'las-vegas':'vegas', 'paul-ricard':'ricard'})
NON_START = {'DNQ','DNS','DNPQ','DNP'}
CREDIT = 'F1DB v2026.23.0 · Adapted under CC BY 4.0 · https://github.com/f1db/f1db'


def encode(data):
    return json.dumps(data, ensure_ascii=False, separators=(',', ':'))


def build(csv_path, source_path):
    if hashlib.sha256(csv_path.read_bytes()).hexdigest() != SOURCE_HASH:
        raise ValueError('Expected F1DB v2026.23.0 CSV')
    archive = ZipFile(csv_path)
    source = ZipFile(source_path)

    def rows(name):
        with archive.open('f1db-' + name + '.csv') as stream:
            yield from csv.DictReader(io.TextIOWrapper(stream, encoding='utf-8-sig'))

    def index(name):
        return {r['id']:r for r in rows(name)}

    drivers, teams, races = index('drivers'), index('constructors'), index('races')
    countries, tracks, gps = index('countries'), index('circuits'), index('grands-prix')
    countries['united-states-of-america']['name'] = 'United States'
    grid = json.loads((DATA / 'season_2027.json').read_bytes())
    rounds = {r['circuit_id']:r['round'] for r in grid['races']}
    active_codes = {d['driver_code'] for t in grid['teams'] for d in t['drivers']}
    by_track, by_year, results, entries = (defaultdict(list) for _ in range(4))
    fastest = defaultdict(list)
    for r in races.values():
        by_track[r['circuitId']].append(r)
        by_year[r['year']].append(r)
    for row in rows('races-race-results'):
        results[row['raceId']].append(row)
        if row['positionText'] not in NON_START:
            entries[row['driverId']].append(row)
    for row in rows('races-fastest-laps'):
        if row['timeMillis']:
            fastest[row['raceId']].append(row)

    def leaders(counter, people):
        if not counter:
            return None
        total = max(counter.values())
        return dict(names=[people[k]['name'] for k,v in counter.items() if v == total], wins=total)

    def winner(race):
        first = [x for x in results[race['id']] if x['positionNumber'] == '1']
        assert first
        return dict(year=int(race['year']), driver_name=' / '.join(drivers[x['driverId']]['name'] for x in first),
                    constructor_name=teams[first[0]['constructorId']]['name'], time=first[0]['time'],
                    laps=int(first[0]['laps'] or 0), event=gps[race['grandPrixId']]['shortName'])

    MAPS.mkdir(exist_ok=True)
    for layout in sorted({r['circuitLayoutId'] for r in races.values()}):
        raw = source.read(f'f1db-2026.23.0/src/assets/circuits/black/{layout}.svg')
        path, = ElementTree.fromstring(raw)
        assert path.tag.endswith('}path')
        attrs = {k:v for k,v in path.attrib.items() if k in ('d','transform')}
        svg = ElementTree.Element('svg', xmlns='http://www.w3.org/2000/svg', viewBox='0 0 500 500')
        ElementTree.SubElement(svg, 'desc').text = CREDIT
        ElementTree.SubElement(svg, 'path', {**attrs, 'fill':'none','stroke':'#192235',
                                            'stroke-width':'9','stroke-linejoin':'round','stroke-linecap':'round'})
        (MAPS / f'{layout}.svg').write_bytes(ElementTree.tostring(svg, encoding='utf-8'))

    layouts = defaultdict(dict)
    catalog = []
    for key, visits in by_track.items():
        track, recent = tracks[key], visits[-1]
        cid = IDS.get(key, key.replace('-', '_'))
        for r in visits:
            layouts[r['year']][r['round']] = [r['circuitLayoutId'],r['direction'],track['name']]
        winners = [winner(r) for r in reversed(visits)]
        wins = Counter(x['driverId'] for r in visits for x in results[r['id']] if x['positionNumber']=='1')
        constructors = Counter(next(x['constructorId'] for x in results[r['id']] if x['positionNumber']=='1') for r in visits)
        layout = recent['circuitLayoutId']
        # The 2004 Bahrain hairpin was revised before 2005.
        record = min((lap for r in visits if r['circuitLayoutId']==layout
                      if not (key=='bahrain' and r['year']=='2004') for lap in fastest[r['id']]),
                     key=lambda lap:int(lap['timeMillis']), default=None)
        venue = dict(circuit_id=cid, circuit_name=track['fullName'], locality=track['placeName'],
                     country=countries[track['countryId']]['name'], lat=float(track['latitude']), long=float(track['longitude']),
                     length_km=float(recent['courseLength']), turns=int(recent['turns']), laps=int(recent['laps']),
                     race_distance_km=float(recent['distance']), first_grand_prix=int(visits[0]['year']),
                     map_image=f'/circuits/layouts/{layout}.svg', years_hosted=sorted({int(r['year']) for r in visits}),
                     round_current=rounds.get(cid), is_current_season=cid in rounds, races_held_count=len(visits),
                     layout_count=len({r['circuitLayoutId'] for r in visits}), direction=recent['direction'],
                     driver_record=leaders(wins,drivers), team_record=leaders(constructors,teams), past_winners=winners[:5])
        # Published event specifications differ from the CSV for Madrid.
        # https://www.formula1.com/en/racing/2026/spain
        if cid == 'madring':
            venue.update(length_km=5.414, race_distance_km=308.399)
        if record:
            venue.update(lap_record_time=record['time'], lap_record_driver=drivers[record['driverId']]['name'],
                         lap_record_year=int(record['year']))
        catalog.append(venue)
    catalog.sort(key=lambda c:(c['round_current'] or 999,c['circuit_name']))
    assert len(catalog)==78 and set(rounds) <= {c['circuit_id'] for c in catalog}
    (DATA / 'circuits_catalog.json').write_text(json.dumps(dict(archive_start_year=1950,source=CREDIT,circuits=catalog),
                                                       indent=2,ensure_ascii=False)+'\n',encoding='utf8')
    (WEB / 'circuitsData.js').write_text(f'// {CREDIT}\nexport const ARCHIVE_START_YEAR = 1950;\n'
        + 'export const OFFICIAL_CIRCUITS = [\n' + ',\n'.join('  '+encode(c) for c in catalog)+'\n];\n',encoding='utf8')
    (WEB / 'raceLayouts.json').write_text(encode(layouts)+'\n',encoding='utf8')

    boards, constructors = defaultdict(list), defaultdict(list)
    for r in rows('seasons-driver-standings'):
        boards[r['year']].append(r)
    for r in rows('seasons-constructor-standings'):
        constructors[r['year']].append(r)
    profiles = {}
    for row in boards['2026']:
        key = row['driverId']
        d = drivers[key]
        if d['abbreviation'] not in active_codes:
            continue
        starts = entries[key]
        def moment(x):
            r = races[x['raceId']]
            return dict(year=int(r['year']), race=gps[r['grandPrixId']]['fullName'], team=teams[x['constructorId']]['name'],
                        result=x['positionText'])
        milestones = {'First start':moment(starts[0])}
        for label, limit in [('First podium',3),('First win',1)]:
            achievement = next((x for x in starts if 0 < int(x['positionNumber'] or 99) <= limit),None)
            if achievement:
                event = moment(achievement)
                same = next((k for k,v in milestones.items() if v==event),None)
                if same:
                    del milestones[same]
                    label = same + ' & ' + label.lower()
                milestones[label] = event
        if not any('podium' in title for title in milestones):
            best = min(starts,key=lambda x:int(x['positionNumber'] or 99))
            if best['positionNumber'] and moment(best) not in milestones.values():
                milestones['Best finish'] = moment(best)
        season = [x for x in starts if x['year']=='2026']
        gain = max((x for x in season if x['positionNumber'] and x['gridPositionNumber'] and not x['reasonRetired']),
                   key=lambda x:int(x['gridPositionNumber'])-int(x['positionNumber']),default=None)
        recovery = None
        if gain and int(gain['gridPositionNumber'])>int(gain['positionNumber']):
            recovery = dict(**moment(gain),grid=int(gain['gridPositionNumber']))
        profiles[d['abbreviation']] = dict(recovery=recovery, seasonStarts=len(season),
            starts=int(d['totalRaceStarts']), wins=int(d['totalRaceWins']),
            poles=int(d['totalPolePositions']), podiums=int(d['totalPodiums']), fastest=int(d['totalFastestLaps']),
            titles=int(d['totalChampionshipWins']), milestones=milestones,
            teams=list(dict.fromkeys(teams[x['constructorId']]['name'] for x in starts)),
            position=int(row['positionNumber']), points=float(row['points']),
            seasonWins=sum(x['year']=='2026' and x['positionNumber']=='1' for x in starts))
    assert profiles.keys()==active_codes
    (WEB / 'driverRecords.json').write_text(json.dumps(profiles,ensure_ascii=False,indent=2)+'\n',encoding='utf8')

    engines = index('engine-manufacturers')
    with ZipFile(DATA / 'season-boards.zip', 'w') as output:
        for year, meetings in by_year.items():
            participants = defaultdict(list)
            cars = defaultdict(dict)
            podiums = []
            for race in meetings:
                t = tracks[race['circuitId']]
                podium = []
                for x in results[race['id']]:
                    did, tid = x['driverId'], x['constructorId']
                    if x['positionText'] not in NON_START:
                        participants[did].append(x)
                    if x['positionNumber'] in ('1','2','3'):
                        podium.append(dict(position=int(x['positionNumber']),driver_id=did,driver_name=drivers[did]['name'],
                            constructor_name=teams[tid]['name'],time=x['time'] or x['gap'] or None))
                        # Two drivers sharing one car still count as one constructor podium.
                        cars[tid][race['id'],x['positionNumber']] = x
                podiums.append(dict(round=int(race['round']),date=race['date'],race_name=gps[race['grandPrixId']]['fullName'],
                    circuit_name=t['fullName'], country=countries[t['countryId']]['name'],podium=podium))
            ranked = {x['driverId']:x for x in boards[year]}
            extra = sorted(participants.keys()-ranked.keys(),key=lambda k:drivers[k]['lastName'])
            driver_rows, team_rows = [], []
            for did in [*ranked,*extra]:
                x, d = ranked.get(did,{}), drivers[did]
                starts = participants[did]
                tids = list(dict.fromkeys(r['constructorId'] for r in starts))
                driver_rows.append(dict(driver_id=did,driver_code=d['abbreviation'],given_name=d['firstName'],
                    family_name=d['lastName'],nationality=countries[d['nationalityCountryId']]['name'],
                    driver_number=Counter(r['driverNumber'] for r in starts).most_common(1)[0][0]
                        if starts and int(year)>=2014 else None,
                    constructor_name=' / '.join(teams[k]['name'] for k in tids) or '—',
                    constructor_id=tids[-1].replace('-','_') if tids else None,
                    position=int(x['positionNumber']) if x.get('positionNumber') else None,
                    status=x.get('positionText','NR'),points=float(x.get('points') or 0),
                    wins=sum(r['positionNumber']=='1' for r in starts),
                    podiums=sum(r['positionNumber'] in ('1','2','3') for r in starts)))
            splits = Counter(x['constructorId'] for x in constructors[year])
            for x in constructors[year]:
                tid, engine = x['constructorId'], x['engineManufacturerId']
                team = teams[tid]
                name = team['name']
                if splits[tid]>1:
                    name += ' · '+engines[engine]['name']
                scores = [r for r in cars[tid].values() if splits[tid]==1 or r['engineManufacturerId']==engine]
                team_rows.append(dict(constructor_id=tid.replace('-','_'), constructor_name=name,
                    nationality=countries[team['countryId']]['name'], position=int(x['positionNumber']) if x['positionNumber'] else None,
                    status=x['positionText'],points=float(x['points'] or 0),
                    wins=sum(r['positionNumber']=='1' for r in scores),podiums=len(scores)))
            board = dict(season=int(year), drivers=driver_rows, constructors=team_rows, races=podiums,
                         unranked=len(extra),source=CREDIT)
            output.writestr(ZipInfo(year+'.json'),encode(board),compress_type=ZIP_DEFLATED)


if __name__ == '__main__':
    build(Path(sys.argv[1]),Path(sys.argv[2]))
