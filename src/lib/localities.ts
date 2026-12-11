export interface Locality {
  id: string
  name: string
  lat: number
  lng: number
}

// Approximate centre points. Ids must match public.localities (see migrations/);
// src/lib/localities.test.ts fails if the two lists drift apart.
export const LOCALITIES: Locality[] = [
  { id: 'banashankari', name: 'Banashankari', lat: 12.9255, lng: 77.5468 },
  { id: 'bannerghatta-road', name: 'Bannerghatta Road', lat: 12.8898, lng: 77.5972 },
  { id: 'basavanagudi', name: 'Basavanagudi', lat: 12.9421, lng: 77.5754 },
  { id: 'begur', name: 'Begur', lat: 12.8777, lng: 77.6281 },
  { id: 'bellandur', name: 'Bellandur', lat: 12.9304, lng: 77.6784 },
  { id: 'btm-layout', name: 'BTM Layout', lat: 12.9166, lng: 77.6101 },
  { id: 'cv-raman-nagar', name: 'CV Raman Nagar', lat: 12.9855, lng: 77.6639 },
  { id: 'dasarahalli', name: 'Dasarahalli', lat: 13.0436, lng: 77.5131 },
  { id: 'electronic-city', name: 'Electronic City', lat: 12.8452, lng: 77.6602 },
  { id: 'hebbal', name: 'Hebbal', lat: 13.0358, lng: 77.597 },
  { id: 'hennur', name: 'Hennur', lat: 13.0358, lng: 77.6431 },
  { id: 'horamavu', name: 'Horamavu', lat: 13.0273, lng: 77.6601 },
  { id: 'hoskote', name: 'Hoskote', lat: 13.0707, lng: 77.7982 },
  { id: 'hsr-layout', name: 'HSR Layout', lat: 12.9121, lng: 77.6446 },
  { id: 'indiranagar', name: 'Indiranagar', lat: 12.9784, lng: 77.6408 },
  { id: 'jp-nagar', name: 'JP Nagar', lat: 12.9063, lng: 77.5857 },
  { id: 'jayanagar', name: 'Jayanagar', lat: 12.9308, lng: 77.5838 },
  { id: 'kr-puram', name: 'KR Puram', lat: 13.0075, lng: 77.6959 },
  { id: 'kadugodi', name: 'Kadugodi', lat: 12.9988, lng: 77.7609 },
  { id: 'kengeri', name: 'Kengeri', lat: 12.9081, lng: 77.4871 },
  { id: 'koramangala', name: 'Koramangala', lat: 12.9352, lng: 77.6245 },
  { id: 'mahadevapura', name: 'Mahadevapura', lat: 12.9915, lng: 77.6874 },
  { id: 'malleshwaram', name: 'Malleshwaram', lat: 13.0055, lng: 77.5692 },
  { id: 'marathahalli', name: 'Marathahalli', lat: 12.9569, lng: 77.7011 },
  { id: 'nagarbhavi', name: 'Nagarbhavi', lat: 12.9606, lng: 77.5097 },
  { id: 'peenya', name: 'Peenya', lat: 13.0285, lng: 77.5197 },
  { id: 'rr-nagar', name: 'Rajarajeshwari Nagar', lat: 12.9274, lng: 77.5155 },
  { id: 'rajajinagar', name: 'Rajajinagar', lat: 12.991, lng: 77.5544 },
  { id: 'ramamurthy-nagar', name: 'Ramamurthy Nagar', lat: 13.012, lng: 77.6777 },
  { id: 'rt-nagar', name: 'RT Nagar', lat: 13.0196, lng: 77.5968 },
  { id: 'sarjapur-road', name: 'Sarjapur Road', lat: 12.901, lng: 77.6874 },
  { id: 'thanisandra', name: 'Thanisandra', lat: 13.0546, lng: 77.6339 },
  { id: 'ulsoor', name: 'Ulsoor', lat: 12.9817, lng: 77.6286 },
  { id: 'uttarahalli', name: 'Uttarahalli', lat: 12.9056, lng: 77.5455 },
  { id: 'varthur', name: 'Varthur', lat: 12.9406, lng: 77.747 },
  { id: 'vidyaranyapura', name: 'Vidyaranyapura', lat: 13.0766, lng: 77.5577 },
  { id: 'vijayanagar', name: 'Vijayanagar', lat: 12.9719, lng: 77.5327 },
  { id: 'whitefield', name: 'Whitefield', lat: 12.9698, lng: 77.75 },
  { id: 'yelahanka', name: 'Yelahanka', lat: 13.1007, lng: 77.5963 },
  { id: 'yeshwanthpur', name: 'Yeshwanthpur', lat: 13.025, lng: 77.534 },
]

const byId = new Map(LOCALITIES.map((l) => [l.id, l]))
export const localityName = (id: string) => byId.get(id)?.name ?? id
