// Coordinates use the same right-facing side elevation for every team.
// The outline on a concealed component marks its approximate location.
export const carParts = [
  {
    id: 'rear', name: 'Rear wing', x: 75, y: 61,
    path: 'M10 25 L130 29 L177 40 L181 73 Q91 60 65 145 L46 144 L12 72 Z',
    text: 'The rear wing presses the back tyres into the road. A steeper angle improves cornering grip but adds drag on the straights.',
    watch: 'Compare the large wing used at Monaco with the shallow one teams bring to Monza.',
  },
  {
    id: 'power', name: 'Power unit', x: 370, y: 112, internal: true,
    path: 'M255 91 L350 51 L444 60 L467 102 L442 165 L269 166 L243 130 Z',
    text: 'Behind the driver, a turbocharged 1.6-litre V6 works with an electric motor-generator. Under braking, that unit recovers energy for the battery.',
    watch: 'On a straight, the motor can send stored energy back to the rear wheels. The 2026 electrical power ceiling is 350 kW.',
  },
  {
    id: 'floor', name: 'Floor', x: 483, y: 188,
    path: 'M218 161 L265 178 L495 179 L554 166 L686 168 L682 201 L230 197 Z',
    text: 'Air speeds up underneath the car, lowering the pressure there. The pressure difference pushes the car towards the road.',
    watch: 'A car can lose grip after riding a kerb if the impact damages the floor or disrupts the airflow beneath it.',
  },
  {
    id: 'halo', name: 'Halo & survival cell', x: 570, y: 69,
    path: 'M467 70 Q545 38 609 51 L651 88 L654 139 L575 150 L554 98 L470 93 Z',
    text: 'The titanium halo helps deflect objects above the cockpit. Below it, a strong carbon-fibre survival cell surrounds the driver.',
    watch: 'Look for the central pillar ahead of the visor and the two rear mounts. All three transfer loads into the chassis.',
  },
  {
    id: 'brakes', name: 'Brakes', x: 812, y: 148, internal: true,
    path: 'M812 106 A42 42 0 1 1 812 190 A42 42 0 1 1 812 106 Z',
    text: 'Inside the wheel, a caliper squeezes pads against a rotating carbon disc. Friction converts the car’s motion into heat.',
    watch: 'A puff of smoke under braking can signal a lock-up. The wheel stops turning while the tyre is still sliding across the track.',
  },
  {
    id: 'front', name: 'Front wing', x: 938, y: 173,
    path: 'M882 133 L943 145 L992 167 L1000 199 L872 201 L885 176 Z',
    text: 'The front wing creates downforce at the nose and shapes the air flowing past the front tyres towards the rest of the car.',
    watch: 'If a driver turns the steering wheel but runs wide, the front tyres may be short of grip. Drivers call that understeer.',
  },
];
