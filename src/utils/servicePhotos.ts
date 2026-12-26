export interface ServicePhoto {
  key: string;
  small: string;
  medium: string;
  fallback: string;
  alt: string;
  serviceImage?: string;
}

interface PhotoService {
  name: string;
  cat: string;
}

const BASE = '/autovivo/services';
const SERVICE_IMAGES = [
  'Battery Boost  Jump Start',
  'Battery Replacement',
  'Brake Pads & Rotors Replacement',
  'Bronze Package',
  'Check Engine Light Diagnosis',
  'Flat Tire Repair',
  'Front Brake Pad Replacement',
  'Front Rotor Replacement',
  'Gold Package',
  'General Service & Diagnosis',
  'Light Bulb Replacement',
  'Oil Change',
  'Rear Brake Pad Replacement',
  'Rear Rotor Replacement',
  'Seasonal Tire Change',
  'Silver Package',
  'Tire Replacement',
  'Tire Rotation',
  'Vehicle Inspection',
];

const normalizeServiceName = (name: string) => name.toLowerCase().replace(/[^a-z0-9]/g, '');

const RULES: Array<[RegExp, string]> = [
  [/mirror/i, 'mirror'],
  [/hood latch/i, 'vehicle-inspection'],
  [/bronze|silver|gold|package/i, 'maintenance-setup'],
  [/km service/i, 'maintenance-setup'],
  [/oil change/i, 'oil-change'],
  [/light on|warning light|dashboard/i, 'steering'],
  [/check engine|diagnos|ecu|tuning/i, 'diagnostic-laptop'],
  [/pre-purchase|used car/i, 'vehicle-inspection'],
  [/leak|exhaust|transmission|smoke|burning/i, 'undercarriage'],
  [/coolant|radiator|water pump|thermostat|overheat|cooling|fluid/i, 'fluid-check'],
  [/steering/i, 'steering'],
  [/battery|boost|won.t start|won.t crank/i, 'battery'],
  [/alternator|charging|starter|electrical/i, 'electrical'],
  [/spark|ignition|misfir|rough|tune-up|stall/i, 'ignition'],
  [/air filter|cold air|intake|egr|oxygen/i, 'air-intake'],
  [/cabin|carplay|android|stereo|audio|speaker|subwoofer|camera|dash cam|remote start|key fob|ac not|heater|power locks/i, 'infotainment'],
  [/belt|timing|knock|tick|noise|gasket|valve|mount/i, 'tech-belt'],
  [/headlight|bulb|lights|lighting/i, 'tech-headlight'],
  [/wiper|windshield|horn/i, 'windshield'],
  [/tire|wheel|hub|suspension|lift kit|lowering|shaking|vibrat|rotation/i, 'jack-lift'],
  [/brake|abs|caliper|rotor/i, 'jack-lift'],
  [/door|window|trunk|tailgate|handle|hinge|latch|lock/i, 'door-panel'],
];

const POOLS: Record<string, string[]> = {
  Popular: ['engine-bay', 'tech-outside', 'tech-engine', 'oil-change'],
  Packages: ['maintenance-setup', 'oil-change', 'vehicle-inspection'],
  'Scheduled Maintenance': ['maintenance-setup', 'oil-change', 'fluid-check', 'engine-bay', 'tech-outside'],
  'Diagnosis & Testing': ['diagnostic-car', 'diagnostic-laptop', 'vehicle-inspection', 'tech-engine'],
  Brakes: ['jack-lift', 'tech-wide', 'undercarriage', 'tech-outside'],
  'Car Buying': ['vehicle-inspection', 'diagnostic-car'],
  'Electrical & Lights': ['electrical', 'battery', 'tech-headlight', 'diagnostic-laptop'],
  Engine: ['engine-acura', 'tech-engine', 'tech-outside', 'engine-bay', 'tech-belt'],
  Performance: ['tech-wide', 'infotainment', 'air-intake', 'tech-engine'],
  Doors: ['door-panel', 'mirror'],
};

const ALT: Record<string, string> = {
  'oil-change': 'Technician pouring fresh engine oil',
  'fluid-check': 'Coolant reservoir and engine fluids under the hood',
  'engine-bay': 'Technician checking a Honda engine bay',
  'vehicle-inspection': 'Car with the hood open for inspection',
  'jack-lift': 'Floor jack lifting a car for service',
  'maintenance-setup': 'Car set up for maintenance with jack and drain pan',
  battery: 'Technician working on a car battery',
  'air-intake': 'Engine air intake and filter housing',
  ignition: 'Engine top with ignition components exposed',
  'engine-acura': 'Acura engine bay during service',
  electrical: 'Technician reaching into the engine bay',
  windshield: 'Front windshield and hood of a car',
  'tech-headlight': 'Technician working beside the headlight',
  'tech-engine': 'AutoVivo technician working on an engine',
  'tech-wide': 'Technician servicing a car in a parking lot',
  'tech-belt': 'Technician removing engine bay trim',
  infotainment: 'Setting up a car touchscreen',
  steering: 'Steering wheel and dashboard',
  mirror: 'Newly replaced side mirror',
  'door-panel': 'Side mirror and door of a white car',
  undercarriage: 'Technician working under a car',
  'diagnostic-laptop': 'Technician running a computer diagnostic',
  'diagnostic-car': 'Diagnostic laptop connected inside a car',
  'tech-outside': 'Technician working under the hood outdoors',
};

const ALTERNATES: Record<string, string[]> = {
  'jack-lift': ['tech-wide', 'undercarriage', 'tech-outside'],
  'maintenance-setup': ['vehicle-inspection', 'fluid-check', 'oil-change'],
  'oil-change': ['fluid-check', 'engine-bay', 'maintenance-setup'],
  'fluid-check': ['oil-change', 'engine-bay', 'undercarriage'],
  'diagnostic-laptop': ['diagnostic-car', 'tech-engine', 'steering'],
  'diagnostic-car': ['diagnostic-laptop', 'tech-engine'],
  'tech-belt': ['tech-engine', 'engine-acura', 'tech-outside', 'ignition'],
  undercarriage: ['jack-lift', 'tech-outside', 'fluid-check'],
  infotainment: ['steering', 'diagnostic-car'],
  steering: ['infotainment', 'diagnostic-laptop'],
  battery: ['electrical', 'tech-engine'],
  electrical: ['battery', 'diagnostic-laptop', 'tech-engine'],
  'door-panel': ['mirror', 'windshield'],
  mirror: ['door-panel'],
  'vehicle-inspection': ['diagnostic-car', 'engine-bay', 'maintenance-setup'],
  'tech-headlight': ['tech-wide', 'electrical'],
  ignition: ['engine-acura', 'tech-belt'],
  'air-intake': ['engine-acura', 'tech-engine'],
  windshield: ['tech-headlight', 'door-panel'],
  'engine-acura': ['tech-engine', 'engine-bay'],
  'engine-bay': ['engine-acura', 'tech-outside'],
  'tech-engine': ['tech-outside', 'tech-belt'],
  'tech-wide': ['tech-engine', 'tech-headlight'],
  'tech-outside': ['tech-engine', 'tech-wide'],
};

export function getServicePhoto(service: PhotoService, index: number, avoid: string[] = []): ServicePhoto {
  const matchedScene = RULES.find(([pattern]) => pattern.test(service.name))?.[1];
  const pool = POOLS[service.cat] || ['tech-outside'];
  let key = matchedScene || pool[index % pool.length];
  const serviceImageName = SERVICE_IMAGES.find(name =>
    normalizeServiceName(name) === normalizeServiceName(service.name)
  );

  if (avoid.includes(key)) {
    const replacement = [...(ALTERNATES[key] || []), ...pool].find(scene => !avoid.includes(scene));
    if (replacement) key = replacement;
  }

  return {
    key,
    small: `${BASE}/${key}-480.webp`,
    medium: `${BASE}/${key}-800.webp`,
    fallback: `${BASE}/${key}-800.jpg`,
    alt: ALT[key] || 'AutoVivo service photo',
    serviceImage: serviceImageName
      ? `${BASE}/service_images/${encodeURIComponent(serviceImageName)}.jpeg`
      : undefined,
  };
}
