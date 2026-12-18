// Office types and how they are found in OpenStreetMap.
//
// Each type has a list of rules. An office matches the type if ANY rule matches.
// A rule can have:
//   tags:    { key: 'value' }            exact tag value
//            { key: ['a', 'b'] }         any of these values
//            { key: true }               tag present with any value
//   name:    'regex'                     case-insensitive, tested on name, name:en,
//                                        official_name and alt_name
//   notName: 'regex'                     drop matches whose name also matches this
// All parts of one rule must match (AND). Rules with only a `name` skip roads,
// railways, bus stops and boundaries so "Tahsil Road" is not shown as an office.
//
// Many Indian offices are mapped only by name, so the name patterns include common
// English spellings plus Hindi/Marathi words. Add your local spellings freely.

export const NAME_RULE_EXCLUDE = [
  'highway',
  'railway',
  'public_transport',
  'route',
  'boundary',
  'place',
  'landuse',
  'shop',
  'waterway',
];

export const OFFICE_TYPES = [
  {
    id: 'tahsil',
    label: 'Tahsil / Taluka office',
    short: 'Tahsil office',
    color: '#ff9f3a',
    rules: [
      {
        name: 'Tahsil|Tehsil|Tahasil|Tahsildar|Tehsildar|Taluka Office|Taluk Office|Taluka Kacheri|Mamlatdar|Mandal Revenue|Revenue Office|तहसील|तहसिल|तालुका कार्यालय',
        notName: 'Road|Marg|Chowk|Nagar$|Colony|School|Hotel|Bank',
      },
    ],
  },
  {
    id: 'collector',
    label: 'Collector office',
    short: 'Collector office',
    color: '#ffd166',
    rules: [
      {
        name: 'Collector|Collectorate|District Magistrate|Deputy Commissioner Office|DC Office|Jilhadhikari|जिल्हाधिकारी|कलेक्टर|जिलाधिकारी',
        notName: 'Road|Marg|Chowk|Colony|Hotel|Bank',
      },
    ],
  },
  {
    id: 'sp',
    label: 'SP / Police HQ',
    short: 'SP office',
    color: '#ef476f',
    rules: [
      {
        name: 'Superintendent of Police|SP Office|S\\.P\\. Office|S\\. P\\. Office|Police Head ?quarters|District Police Office|Commissioner of Police|Police Commissioner|पोलीस अधीक्षक|पोलिस अधीक्षक|पुलिस अधीक्षक|पोलीस आयुक्त',
        notName: 'Road|Marg|Chowk|Colony|School',
      },
    ],
  },
  {
    id: 'civil_hospital',
    label: 'Civil / Govt hospital',
    short: 'Govt hospital',
    color: '#06d6a0',
    rules: [
      {
        tags: { amenity: 'hospital' },
        name: 'Civil|District Hospital|District General|General Hospital|Government|Govt|Sub[- ]?District|Rural Hospital|Upazila|ESIC|ESI Hospital|Railway Hospital|Cantonment|Municipal|Corporation|Sarkari|सरकारी|शासकीय|जिल्हा रुग्णालय|जिला अस्पताल|ग्रामीण रुग्णालय|उपजिल्हा',
        notName: 'Veterinary|Animal',
      },
      { tags: { amenity: 'hospital', 'operator:type': ['government', 'public'] } },
    ],
  },
  {
    id: 'med_college',
    label: 'Govt medical college',
    short: 'Medical college',
    color: '#73e6f0',
    rules: [
      {
        name: 'Government Medical College|Govt\\.? Medical College|Government Medical|GMC|AIIMS|All India Institute of Medical|Medical College and Hospital|Institute of Medical Sciences|शासकीय वैद्यकीय महाविद्यालय|राजकीय मेडिकल कॉलेज',
        notName: 'Road|Marg|Chowk|Colony|Store|Medical Store|Pharmacy',
      },
      {
        tags: { amenity: ['college', 'university', 'hospital'], 'operator:type': ['government', 'public'] },
        name: 'Medical',
      },
    ],
  },
  {
    id: 'police',
    label: 'Police stations',
    short: 'Police station',
    color: '#4895ef',
    rules: [{ tags: { amenity: 'police' } }],
  },
  {
    id: 'phc',
    label: 'PHC / CHC',
    short: 'Health centre',
    color: '#80ed99',
    rules: [
      {
        tags: { amenity: ['hospital', 'clinic', 'doctors'] },
        name: 'Primary Health|Community Health|PHC|CHC|Urban Health|Health Cent|Health Post|Arogya|प्राथमिक आरोग्य|आरोग्य केंद्र|स्वास्थ्य केंद्र',
      },
      { tags: { healthcare: ['clinic', 'centre'], 'operator:type': ['government', 'public'] } },
    ],
  },
  {
    id: 'local_body',
    label: 'ZP / Panchayat / Municipal',
    short: 'Local body office',
    color: '#c77dff',
    rules: [
      { tags: { amenity: 'townhall' } },
      {
        name: 'Zilla Parishad|Zila Parishad|District Council|Panchayat Samiti|Block Development|BDO Office|Municipal Corporation|Municipal Council|Nagar Palika|Nagar Parishad|Nagar Panchayat|Gram Panchayat|Grampanchayat|Ward Office|जिल्हा परिषद|पंचायत समिती|ग्रामपंचायत|ग्राम पंचायत|नगरपालिका|नगर परिषद|महानगरपालिका',
        notName: 'Road|Marg|Chowk|Colony|School|Hospital',
      },
    ],
  },
  {
    id: 'court',
    label: 'Courts',
    short: 'Court',
    color: '#f4a261',
    rules: [{ tags: { amenity: 'courthouse' } }],
  },
  {
    id: 'rto',
    label: 'RTO',
    short: 'RTO',
    color: '#e9c46a',
    rules: [
      {
        name: 'RTO|Regional Transport|Sub[- ]?Regional Transport|Road Transport Office|Transport Office|प्रादेशिक परिवहन|उप प्रादेशिक परिवहन',
        notName: 'Road|Marg|Chowk|Colony|Driving School',
      },
    ],
  },
  {
    id: 'post',
    label: 'Post offices',
    short: 'Post office',
    color: '#e76f51',
    rules: [{ tags: { amenity: 'post_office' } }],
  },
  {
    id: 'fire',
    label: 'Fire stations',
    short: 'Fire station',
    color: '#ff595e',
    rules: [{ tags: { amenity: 'fire_station' } }],
  },
  {
    id: 'passport',
    label: 'Passport office',
    short: 'Passport office',
    color: '#90e0ef',
    rules: [{ name: 'Passport Seva|Passport Office|Regional Passport|POPSK|PSK' , notName: 'Photo|Studio|Agent|Consultant'}],
  },
];

export const TYPE_BY_ID = Object.fromEntries(OFFICE_TYPES.map((t) => [t.id, t]));
export const TYPE_ORDER = Object.fromEntries(OFFICE_TYPES.map((t, i) => [t.id, i]));

// Shown first time the full page opens.
export const DEFAULT_TYPE_IDS = ['tahsil', 'collector', 'sp', 'civil_hospital', 'med_college'];

// Shown on the small dashboard card (nearest one of each).
export const CARD_TYPE_IDS = ['tahsil', 'collector', 'sp', 'civil_hospital', 'med_college'];

export function sortTypeIds(ids) {
  return [...ids].filter((id) => TYPE_BY_ID[id]).sort((a, b) => TYPE_ORDER[a] - TYPE_ORDER[b]);
}
