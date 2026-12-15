import { useWebsiteContent } from './websiteContent';

export const CHURCH_ADDRESS = 'Lot 2 Block 2 Filipinas Ave. UPS 5, Brgy. San Isidro, Parañaque City';
export const CHURCH_DIRECTIONS_URL = 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(
  'Manila Central Church, ' + CHURCH_ADDRESS,
);

const defaultGatherings = [
  {
    lang: 'Filipino Service',
    time: 'Sunday 9:30–11:10 AM',
    title: 'Filipino Sunday Sermon Service',
    pastor: 'Sr. Pastor Park Heung Soon',
    loc: 'Main Hall (3rd Floor)',
  },
  {
    lang: 'Korean Service',
    time: 'Sunday 2:00–4:00 PM',
    title: 'Korean Sunday Sermon Service',
    pastor: 'Sr. Pastor Park Heung Soon',
    loc: 'Medium Hall (2nd Floor)',
  },
  {
    lang: 'Midweek Service',
    time: 'Wednesday 7:00–9:00 PM',
    title: 'Wednesday Midweek Sermon',
    pastor: 'Pastor Jayson Rolusta',
    loc: 'Main Hall (3rd Floor)',
  },
  {
    lang: 'Youth & Young Adults',
    time: 'Saturday 2:00 PM & 7:00 PM',
    title: 'HS & YAG Fellowships',
    pastor: 'Evg. Romnick Dadangue',
    loc: 'Medium Hall (2nd Floor)',
  },
];

export function useChurchGatherings() {
  return useWebsiteContent('home.gatherings', defaultGatherings);
}
