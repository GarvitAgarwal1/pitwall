// Session lengths and points refer to the regular 2026 championship format.
export const chapters = [
  ['weekend', 'Race weekend', 'The race weekend'],
  ['points', 'Scoring', 'Championship points'],
  ['tyres', 'Tyres & pits', 'Tyres and pit strategy'],
  ['circuits', 'Circuits', 'The racing line'],
  ['cars', 'The car', 'Inside an F1 car'],
  ['flags', 'Flags & rules', 'Flags and penalties'],
  ['radio', 'Team radio', 'Decoding team radio'],
];

export const points = {
  race: [25, 18, 15, 12, 10, 8, 6, 4, 2, 1],
  sprint: [8, 7, 6, 5, 4, 3, 2, 1],
};

export const sessions = {
  FP1: ['Practice 1', '60 min', 'Drivers learn how the car feels on track. Engineers compare their simulations with real lap data and try different settings.'],
  FP2: ['Practice 2', '60 min', 'Watch the long runs. Teams often load up on fuel to see how the tyres hold up over a race stint.'],
  FP3: ['Practice 3', '60 min', 'The final chance to tune the car before qualifying. Light fuel loads and fresh tyres give a first hint of one-lap pace.'],
  SQ: ['Sprint qualifying', '12 / 10 / 8 min', 'Three short sessions decide the Sprint grid. Six cars drop out in SQ1 and six more in SQ2. The quickest ten fight for first in SQ3.'],
  S: ['Sprint', '≈ 100 km', 'A short race with no compulsory pit stop. The top eight score points. The result does not set the Grand Prix grid.'],
  Q: ['Qualifying', '18 / 15 / 13 min', 'With 22 cars, six go out in Q1 and six in Q2. The final ten compete for pole position in Q3. Grid penalties can change the starting order.'],
  GP: ['Grand Prix', '≈ 305 km', 'Drivers race over the shortest whole number of laps that exceeds 305 km, or 260 km in Monaco. The top ten ordinarily score points.'],
};

export const weekends = {
  standard: [['FP1', 'FP2'], ['FP3', 'Q'], ['GP']],
  sprint: [['FP1', 'SQ'], ['S', 'Q'], ['GP']],
};

export const tyres = [
  ['Soft', 'Red sidewall. Usually the quickest over one lap, so teams often save a fresh set for qualifying. The grip can fade quickly.', 'S', '#f54752'],
  ['Medium', 'Yellow sidewall. A balance between speed and tyre life. Starting on mediums can leave a team more options for its first stop.', 'M', '#ffcd31'],
  ['Hard', 'White sidewall. Often takes longer to warm up but can run a longer stint. Watch how much time the driver loses on the first lap out of the pits.', 'H', '#f5f6fa'],
  ['Intermediate', 'Green sidewall. Shallow grooves clear water on a damp or drying circuit. The moment slicks become faster is called the crossover.', 'I', '#15c987'],
  ['Full wet', 'Blue sidewall. Deep grooves disperse standing water. Even with wet tyres, heavy spray can make it unsafe to continue racing.', 'W', '#3492ff'],
];

export const corners = [
  ['Chicane', 'At Monza’s first corner, drivers brake hard and change direction twice. A good exit matters all the way through Curva Grande.', 'Monza', 'M-5 33 H107 Q122 33 122 48 V72 Q122 87 137 87 H310'],
  ['Hairpin', 'Monaco’s Fairmont Hairpin turns the car almost 180 degrees. Drivers need enormous steering lock and a careful touch on the throttle.', 'Monaco', 'M-5 89 L220 95 C280 96 280 23 220 24 L-5 35'],
  ['High-speed esses', 'At Silverstone, the approach to Maggotts shapes the line through Becketts. An early mistake costs speed through the entire sequence.', 'Silverstone', 'M-5 75 C40 75 51 22 96 34 S146 107 190 86 S242 24 310 44'],
];

export const phases = [
  ['Braking', 'Start wide and shed most of the speed while the car is still straight.'],
  ['Turn-in', 'Ease off the brakes as you steer in. Overlapping braking with steering is called trail braking.'],
  ['Apex', 'Pass close to the inside edge. A later apex can help the driver accelerate sooner on exit.'],
  ['Exit', 'Open the steering and feed in power, using the available track width.'],
];

export const flags = [
  ['Green flag', 'The previous hazard zone ends here. Racing can resume when other restrictions allow.', 'green'],
  ['Yellow flag', 'Slow down, avoid overtaking and be ready to change direction. There is a hazard ahead.', 'yellow'],
  ['Double yellow', 'Slow down significantly. Do not overtake. Be ready to change direction or stop, especially if marshals are on track.', 'double-yellow'],
  ['Red flag', 'The session is suspended. Slow down, avoid overtaking and follow race control’s instructions to return to the pits.', 'red'],
  ['Blue flag', 'In a race, a faster car is about to lap you. Let it through at the earliest safe opportunity.', 'blue'],
  ['White flag', 'A much slower vehicle is on the circuit ahead. It could be a damaged car or a service vehicle.', 'white'],
  ['Yellow and red stripes', 'Grip has dropped ahead, often because of oil or water on the track.', 'slippery'],
  ['Black and white', 'A warning to the driver shown on the number board, often for driving standards or repeated track limits breaches.', 'bw'],
  ['Black with orange disc', 'The car has a potentially dangerous mechanical problem. The driver must pit for repairs. Nicknamed the meatball flag.', 'meatball'],
  ['Black flag', 'The named driver is disqualified and must come into the pits.', 'black'],
  ['Chequered flag', 'The session or race has ended. Penalties and technical checks can still change the final result.', 'checkered'],
];

export const radio = [
  ['“Box, box”', 'Come into the pits at the end of this lap. The crew is getting ready for you.'],
  ['“Lift and coast”', 'Release the throttle before the usual braking point. The car slows naturally, which can save fuel and help cool the brakes. Often shortened to LiCo.'],
  ['“Plan B”', 'Switch to a strategy agreed before the race. It might mean an extra stop or a longer stint. Plan A, B and C mean different things to different teams.'],
  ['“The tyres are graining”', 'Small strips of rubber tear away and stick to the tread, reducing grip. Blistering is different. Excess heat below the surface creates blisters that can break open.'],
  ['“I’ve flat-spotted it”', 'A wheel stopped turning under braking. That lock-up wore one patch of the tyre flat, which can cause vibration at speed.'],
  ['“We’re in a train”', 'Several cars are running close together. If each gets a tow or a passing aid from the car ahead, it can be hard for anyone to overtake.'],
  ['“The car is porpoising”', 'Downforce repeatedly builds and falls away as the car gets close to the track, making the car bounce at speed.'],
  ['“Strat mode” or “diff”', 'Change a setting on the steering wheel. A strategy mode can affect energy use. The differential changes how the rear wheels turn relative to one another.'],
  ['“Swap positions”', 'A team order to let a team-mate past, often because the cars are on different strategies.'],
];

export const notes = {
  weekend: [
    ['What is Formula 1?', 'Teams design single-seater cars to a shared set of rules called a formula. Eleven teams enter two cars each. Drivers compete for one championship and their combined points decide the constructors’ title.'],
    ['Formation lap and lights out', 'The field usually follows the pole sitter around a formation lap to warm the tyres and brakes. The cars stop in their grid boxes. Five red lights come on in sequence. When they go out, the race starts.'],
    ['What sets the starting grid?', 'Qualifying sets the provisional order. Grid penalties can move a driver back, and a team that makes certain setup changes may have to start from the pit lane. On a Sprint weekend, the shorter qualifying session sets only the Sprint grid.'],
    ['What should I watch in practice?', 'Compare consecutive laps on the same compound. A single fast lap may come from fresh tyres and a light fuel load. A steady run over several laps tells you more about tyre wear, though the fuel loads may still differ.'],
    ['Parc fermé', 'Once parc fermé applies, teams face tight limits on setup changes. A Sprint weekend has a window after the Sprint to work on the cars before Grand Prix qualifying.'],
    ['Gap vs interval', 'Gap measures time behind the leader. Interval measures time behind the next car ahead. If P2 is 3 seconds behind P1 and P3 is 5 seconds behind P1, the interval from P3 to P2 is 2 seconds.'],
    ['Out lap, push lap and in lap', 'On an out lap the driver leaves the pits and prepares the tyres. On a push lap they aim for a fast time. An in lap brings them back to the garage.'],
    ['Fastest lap vs lap record', 'Fastest lap is the quickest lap of this race. An official circuit lap record is the quickest race lap ever set on that layout. A faster qualifying time does not replace it.'],
  ],
  points: [
    ['How do constructors score?', 'Add the points from both cars. Finishing first and second earns 43 points in a full Grand Prix. Taking both places in the Sprint as well brings the weekend total to 58.'],
    ['Does fastest lap earn a point?', 'No. From 2019 to 2024 a top-ten finisher could earn a bonus point for fastest lap. The bonus ended in 2025.'],
    ['What breaks a tie?', 'Countback starts with the number of Grand Prix wins. If those are equal, compare second places, then third places and so on.'],
    ['What happens in a shortened race?', 'The full points scale starts at 75% of the scheduled race distance. Shorter races have reduced scales at the 25%, 50% and 75% thresholds, subject to minimum racing requirements.'],
    ['Can a retired driver score?', 'Yes, if classified in a points position. The distance threshold is 90% of the winner’s completed laps, rounded down. In a 53-lap race that means at least 47 laps.'],
  ],
  tyres: [
    ['Do the compounds change?', 'The three slick options are relative to each race. A tyre labelled hard at one circuit could be the medium at another. A stint is the run of laps on one set.'],
    ['When is a pit stop required?', 'Normally, a driver must use at least two different dry compounds in a Grand Prix unless they use intermediates or wets. A Sprint has no compulsory tyre change.'],
    ['Why does a two-second stop cost so much time?', 'The jacks lift the car while four crews change the wheels together. The stopwatch only measures the stationary time. Slowing down, driving through the pit lane and accelerating back up to speed cost much more.'],
    ['Undercut', 'Stop before a rival and use the extra grip of fresh tyres to get ahead when they stop. It works best with clear track and a quick warm-up.'],
    ['Overcut', 'Stay out while a rival stops. If they rejoin in traffic or struggle with cold tyres, a few quick laps can put you ahead after your stop.'],
    ['Double stack', 'Both team-mates pit on the same lap. If they arrive too close together the second driver has to wait for the crew.'],
    ['Why pit under the Safety Car?', 'The cars on track are moving more slowly, so the time lost relative to them is often smaller. The same can happen under the Virtual Safety Car.'],
  ],
  circuits: [
    ['Double apex', 'A long bend can take a driver close to the inside edge twice. Going too fast through the first part can spoil the second.'],
    ['Kerbs and track limits', 'The white lines mark the track edge. Drivers may use some kerb while staying within the rules. Tall raised kerbs, sometimes called sausage kerbs, can upset or damage the car.'],
    ['Slipstream or tow', 'The car ahead leaves a wake. Following it down a straight reduces drag and can help the chasing car pull alongside.'],
    ['Clean air and dirty air', 'In a corner the same turbulent wake can reduce downforce and cooling. Moving out into clean air can restore grip.'],
    ['Track evolution', 'As cars put rubber on the racing line, grip often improves. Rain, dust or changing temperatures can reverse the trend.'],
    ['Street vs permanent circuits', 'Street circuits such as Baku use public roads and often have walls close by. Purpose-built tracks such as Suzuka tend to have more room for run-off.'],
  ],
  cars: [
    ['Downforce vs drag', 'Downforce gives tyres more grip in corners. Drag resists forward motion. A car set up for Monza’s long straights usually carries less wing than one set up for Monaco.'],
    ['Where does the electrical energy come from?', 'Under braking, the motor-generator on the drivetrain, called the MGU-K, converts motion into electrical energy. The battery stores it. Under acceleration the same unit can turn electrical energy back into torque at the rear wheels.'],
    ['What changed in 2026?', 'The hybrid system puts more emphasis on electrical power. The turbocharged V6 uses advanced sustainable fuel, and the MGU-H, which recovered energy from the turbo, has gone. Drivers also control movable elements on both wings.'],
    ['Active aerodynamics', 'From 2026, movable front and rear wing elements let drivers switch between a high-downforce corner setting and a lower-drag setting on eligible straights. Proximity to another car is not required.'],
    ['Overtake mode', 'A driver close enough at a detection point can access extra electrical deployment to attack. This is separate from moving the wings.'],
    ['DRS, 2011–2025', 'The Drag Reduction System opened a flap on the rear wing. In a race a driver normally needed to be within one second of the car ahead at a detection point to use it in a designated zone.'],
    ['Component limits', 'Teams have a limited allocation of power unit components per season. Using additional units can cost starting positions.'],
  ],
  flags: [
    ['Who makes the decisions?', 'Marshals signal hazards from trackside. Race control coordinates the session and can deploy the Safety Car. Stewards examine incidents using evidence such as onboard video and timing data, then decide whether a penalty is warranted.'],
    ['Safety Car and Virtual Safety Car', 'Under the Safety Car, drivers slow down and form a queue. Under the VSC they follow a timing target around the lap. Overtaking is normally prohibited in both cases.'],
    ['Five or ten seconds', 'For a time penalty the crew must wait before working on the car at its next stop. If the driver makes no further stop, the time is normally added to the result.'],
    ['Drive-through', 'The driver passes through the pit lane at the speed limit without stopping. The time lost depends on the circuit.'],
    ['Ten-second stop and go', 'The driver must stop in the pit box for ten seconds without the crew servicing the car.'],
    ['Grid drop or pit-lane start', 'Impeding another car or exceeding component limits can cost grid places. Certain setup changes under parc fermé can mean starting from the pit lane.'],
    ['Track limits and deleted laps', 'Taking all four wheels beyond the white line can cost a timed lap in qualifying. Repeated breaches in a race can bring a time penalty.'],
    ['Penalty points', 'A driver who reaches 12 Super Licence penalty points in a rolling 12-month period receives a one-race ban. These are separate from championship points.'],
  ],
};

export const codes = [
  ['DNF', 'Did not finish. A driver who retired late can still be classified.'],
  ['DNS', 'Did not start the race. A pit-lane start still counts as a start.'],
  ['DSQ', 'Disqualified and excluded from the result.'],
  ['NC', 'Not classified, usually because the car did not cover enough laps.'],
  ['IN / PIT', 'The car is in the pit lane.'],
  ['OUT', 'The driver has left the pits on an out lap.'],
  ['SC', 'Safety Car. The field slows and lines up behind it.'],
  ['VSC', 'Virtual Safety Car. Drivers follow a minimum time set by race control.'],
  ['PU', 'Power unit. The combustion engine and its hybrid systems.'],
  ['TL', 'Track limits. The white lines define the edge of the circuit.'],
];

export const sectors = [
  ['Purple', 'Fastest sector of the session across all drivers.', '28.117'],
  ['Green', 'A personal best for this driver.', '33.402'],
  ['Yellow', 'Slower than this driver’s best.', '26.893'],
];

// Fictional, self-contained examples. No live race order or team strategy is implied.
export const scenarios = {
  weekend: {
    question: 'A driver wins the Sprint, then qualifies sixth for the Grand Prix. With no penalties, where do they start the Grand Prix?',
    choices: ['First', 'Sixth'], answer: 1,
    why: 'The Sprint awards points. Grand Prix qualifying sets the starting order for the main race.',
  },
  points: {
    question: 'Your cars finish second and fifth in a full-points Grand Prix. How many points does the team take home?',
    choices: ['25 points', '28 points', '30 points'], answer: 1,
    why: 'Second place earns 18 points and fifth earns 10. Both cars count towards the constructors’ championship.',
  },
  tyres: {
    question: 'You trail by 1.4 seconds. You pit first and gain 2 seconds on fresh tyres before your rival stops. Both pit stops cost the same. Who comes out ahead?',
    choices: ['Your car', 'Your rival'], answer: 0,
    why: 'Your undercut earned 2 seconds and erased a 1.4-second gap. You now lead by 0.6 seconds. Traffic on your out lap could have reversed the result.',
  },
  circuits: {
    question: 'A slow corner leads onto the longest straight. Which line could help you get back on the throttle sooner?',
    choices: ['An earlier apex', 'A later apex'], answer: 1,
    why: 'A later apex can straighten the exit. Even a small advantage in exit speed can carry all the way down the straight.',
  },
  cars: {
    question: 'A driver is alone on an eligible straight. Which system can still reduce drag?',
    choices: ['Active wings', 'Overtake mode'], answer: 0,
    why: 'Active wings change the airflow. Overtake mode concerns electrical deployment and depends on the gap to another car.',
  },
  flags: {
    question: 'A driver crosses the line third, 3.2 seconds ahead of fourth. An unserved five-second time penalty is added. Who ranks higher?',
    choices: ['The original P3', 'The original P4'], answer: 1,
    why: 'Five seconds outweighs the 3.2-second gap. The car that crossed fourth is now 1.8 seconds ahead on corrected time.',
  },
  radio: {
    question: 'The engineer asks for “lift and coast” into turn one. When should the driver lift off the throttle?',
    choices: ['Before the usual braking point', 'At the apex'], answer: 0,
    why: 'Lifting early gives the car time to slow on its own before braking. That can save fuel and reduce brake temperatures.',
  },
};
