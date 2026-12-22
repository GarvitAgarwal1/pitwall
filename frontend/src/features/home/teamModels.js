// Unmodified third-party models. Use the hosted viewer, never redistribute the source files.
const dave = { name: 'Dave Love SketchFab', handle: 'Tyler_Dave' };
const attribution = 'https://creativecommons.org/licenses/by/4.0/';

function model(title, uid, artist = dave, license = attribution) {
  return { title, uid, artist, license, url: 'https://sketchfab.com/models/' + uid };
}

export const teamModels = {
  mercedes: model('W17', 'b806f1e70aa343219e7158169549b97b'),
  ferrari: model('SF-26', 'e5ca6cecdc42449283f4bed27360f2a7'),
  red_bull: model('RB22', '0a3d24a58e0549d591a5a48c22eec383'),
  mclaren: model('MCL40', '96214ad5624f42a0861f77008f8d29e7'),
  aston_martin: model('AMR26', 'a50d1c7bc086455c9412470d93fc3fc7'),
  alpine: model('Alpine 2026', '18c8bf91a4ae432eab8f1c6971b90078',
    { name: 'Ignacio Ramallo 3D', handle: 'IgnacioRamallo_3D' }, null),
  williams: model('FW48', '4efa51e6d64a4192a83418f1b715c671'),
  rb: model('Racing Bulls 2026', '303e8dc1b861449988c5d7fc0831de79',
    { name: 'ktototam9', handle: 'ktototam9' }),
  haas: model('VF-26', '1f41e03886724bc6acd16c92402989bc'),
  audi: model('R26', '32bf228264b047669b100b0f1b8769ac'),
  cadillac: model('MAC-26', '95bcd37aa7c649779efc33b90b6c023e'),
};

// Sketchfab cameras are authored for landscape. Preserve each artist's target
// and fit the long side of the car when the viewer narrows, including on rotation.
export function fitCamera(model, view, aspect) {
  const { target, position } = view;
  const [x, y, z] = position.map((p, i) => p - target[i]);
  const racingBulls = model === teamModels.rb;
  const offset = racingBulls ? [.64*x - .77*y, .77*x + .64*y, .58*z] : [x, y, z];
  const width = racingBulls ? 1.6 : model === teamModels.haas ? 1.8 : 2.08;
  const scale = (racingBulls ? .68 : 1) * Math.max(1, width / Math.max(.7, aspect));
  return { position: offset.map((p, i) => target[i] + scale*p), target };
}
