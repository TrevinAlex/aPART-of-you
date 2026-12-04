// The catalogue is the supplied database export: one row per listing with no
// empty cells, exactly the data supabase/seed.sql loads.
//   [listing_id, price_usd, image_path, listing_url, country, region, city,
//    built, floors, type, floor, rooms, bedrooms, bathrooms, area_m2,
//    living_m2, building_id, property_id, place]
//
// demoListings powers the demo backend, and scripts/generate-seed.mjs writes
// supabase/seed.sql from it, so the two always match.

const IMG = 'https://realting.com/uploads/bigSlider/';

/** Photo rules shared by the add-home form and its validator. */
export const PHOTO_LIMIT = 2 * 1024 * 1024;
export const PHOTO_TYPES = ['image/jpeg', 'image/png', 'image/webp'];

export const propertyTypes = [
  'Apartment',
  'Condo',
  'Cottage',
  'House',
  'Multilevel Apartment',
  'Penthouse',
  'Villa'
];

const ROWS = [
  ['LST002', 1108667, '87b/67960b9229216decf200460d37dca.webp', 'https://realting.com/property-for-sale/turkey/inest-homes/1767446', 'Turkey', 'Mediterranean Region', 'Kalkan', 2021, 2, 'Villa', 2, 4, 3, 2, 500, 480, 'B002', 'P002', 'Kalkan'],
  ['LST003', 173211, '030/a115091710bbd90676afae0ffb1df.webp', 'https://realting.com/property-for-sale/turkey/fsbo/1766776', 'Turkey', 'Mediterranean Region', 'Antalya', 2022, 5, 'Apartment', 2, 2, 1, 1, 65, 60, 'B003', 'P003', 'Antalya'],
  ['LST004', 99900, 'e9a/e061e09c8544dd3e449393b82e3b8.webp', 'https://realting.com/property-for-sale/thailand/alza-real-estate/1754337', 'Thailand', 'Chon Buri Province', 'Pattaya', 2020, 15, 'Apartment', 5, 2, 1, 1, 40, 40, 'B004', 'P004', 'Pattaya'],
  ['LST005', 67000, '453/aa2f3e8c7387dd5f91d4271ecc4e0.webp', 'https://realting.com/property-for-sale/thailand/alza-real-estate/1754327', 'Thailand', 'Chon Buri Province', 'Pattaya', 2026, 8, 'Apartment', 3, 3, 2, 1, 36, 36, 'B005', 'P005', 'Pattaya'],
  ['LST006', 35622, '16f/406c7a33e86a7ca2f5285bf817e47.webp', 'https://realting.com/property-for-sale/georgia/flatiko-llc/1765932', 'Georgia', 'Abkhazia', 'Batumi', 2026, 8, 'Apartment', 3, 1, 1, 1, 28, 28, 'B006', 'P006', 'Batumi'],
  ['LST007', 274415, '9c8/6f1d74ccdc5e0d8153dbcbb49d147.webp', 'https://realting.com/property-for-sale/turkey/fsbo/1732620', 'Turkey', 'Mediterranean Region', 'Alanya', 2007, 2, 'Apartment', 2, 5, 4, 4, 245, 245, 'B007', 'P007', 'Alanya'],
  ['LST008', 44700, 'b50/f4bbb75591310bcd8fa4a68e2564e.webp', 'https://realting.com/property-for-sale/thailand/alza-real-estate/1754393', 'Thailand', 'Chon Buri Province', 'Pattaya', 2026, 8, 'Apartment', 2, 1, 1, 1, 25, 25, 'B005', 'P008', 'Pattaya'],
  ['LST009', 168881, 'dd6/fa8ca136c5c1.webp', 'https://realting.com/property-for-sale/montenegro/red-feniks-montenegro/1333002', 'Montenegro', 'Herceg Novi', 'Herceg Novi', 2015, 4, 'Apartment', 4, 2, 1, 1, 74, 74, 'B008', 'P009', 'Herceg Novi'],
  ['LST010', 254404, '820/d3fabba126d2867aaba6a70a114d5.webp', 'https://realting.com/property-for-sale/montenegro/red-feniks-montenegro/1674799', 'Montenegro', 'Budva Municipality', 'Becici', 2015, 16, 'Apartment', 12, 2, 1, 1, 50, 50, 'B009', 'P010', 'Becici'],
  ['LST011', 199268, '025/e2cc67847670bdedda8a544a3a9d2.webp', 'https://realting.com/property-for-sale/northern-cyprus/properties-and-partners/1721836', 'Northern Cyprus', 'Kyrenia District', 'Kyrenia', 2027, 1, 'Penthouse', 1, 2, 1, 2, 96, 86, 'B010', 'P011', 'Kyrenia'],
  ['LST012', 297706, '18c/290243e0f845686631520ca403956.webp', 'https://realting.com/property-for-sale/montenegro/red-feniks-montenegro/1687621', 'Montenegro', 'Herceg Novi', 'Herceg Novi', 2015, 4, 'Apartment', 4, 2, 1, 1, 48, 48, 'B011', 'P012', 'Herceg Novi'],
  ['LST013', 693045, '505/e192ec009e647b593aec02ff65274.webp', 'https://realting.com/property-for-sale/lithuania/crew-estate/1584940', 'Lithuania', 'Vilnius County', 'Vilnius', 2022, 5, 'House', 3, 2, 2, 1, 312, 312, 'B012', 'P013', 'Vilnius'],
  ['LST014', 295000, '1c6/9af3546b68c741d16c5d0ec40a402.webp', 'https://realting.com/property-for-sale/belarus/ekspressnedvizhimost-rielt-roman/1684279', 'Belarus', 'Minsk District', 'Haranski sielski Saviet', 2017, 3, 'Cottage', 3, 2, 2, 1, 555, 555, 'B013', 'P014', 'Haranski sielski Saviet'],
  ['LST015', 97930, '6e3/0b551cfb6bfe550b5a0f2fe96f10a.webp', 'https://realting.com/property-for-sale/united-arab-emirates/dda-real-estate/1733867', 'UAE', 'Dubai', 'Dubai', 2024, 6, 'Apartment', 3, 1, 1, 1, 38, 38, 'B014', 'P015', 'UAE'],
  ['LST016', 314990, '08e/1d546e282854c28aa0458723d10ee.webp', 'https://realting.com/property-for-sale/czech-republic/kv-property-s-r-o/1720630', 'Czech Republic', 'Prague', 'Prague', 2023, 4, 'Apartment', 2, 4, 2, 1, 54, 54, 'B015', 'P016', 'Prague'],
  ['LST017', 72000, '188/e572e268f2da2b07aebfba8610d7a.webp', 'https://realting.com/uzbekistan/property/1768138', 'Uzbekistan', 'Tashkent', 'Tashkent', 2020, 8, 'Apartment', 1, 2, 1, 1, 36, 36, 'B016', 'P017', 'Tashkent'],
  ['LST018', 260863, '66a/f86207a2b18ae3ca5308808b5066e.webp', 'https://realting.com/property-for-sale/turkey/tekce-overseas/1731560', 'Turkey', 'Mediterranean Region', 'Alanya', 2022, 5, 'Penthouse', 3, 4, 3, 2, 150, 135, 'B017', 'P018', 'Alanya'],
  ['LST019', 42642, 'd41/509389a6367c3874f38a2ae1ca934.webp', 'https://realting.com/property-for-sale/thailand/mezhdunarodnoe-agentstvo-nedvizhimosti-habita/1654716', 'Thailand', 'Chon Buri Province', 'Pattaya', 2023, 8, 'Apartment', 6, 1, 1, 1, 25, 25, 'B018', 'P019', 'Pattaya'],
  ['LST021', 228147, '879/830a99c33c5b7.webp', 'https://realting.com/property-for-sale/montenegro/athos/852234', 'Montenegro', 'Podgorica Capital City', 'Podgorica', 2015, 4, 'Apartment', 2, 5, 5, 2, 128, 128, 'B019', 'P021', 'Podgorica'],
  ['LST022', 304177, '909/2f9e68462f5d7c5c23d27ba0f2504.webp', 'https://realting.com/property-for-sale/turkey/stay-property/1638198', 'Turkey', 'Central Anatolia Region', 'Akarca', 2022, 3, 'Apartment', 2, 3, 3, 1, 147, 147, 'B020', 'P022', 'Akarca'],
  ['LST023', 288036, '877/fad2272a68f.webp', 'https://realting.com/property-for-sale/montenegro/md-realty/298058', 'Montenegro', 'Bar Municipality', 'Budva', 2018, 4, 'Apartment', 4, 2, 2, 1, 48, 48, 'B021', 'P023', 'Budva'],
  ['LST024', 122000, 'd92/7f86997a514b043e5336faad30f3a.webp', 'https://realting.com/property-for-sale/belarus/centr-nedvizhimost-7ya/1768043', 'Belarus', 'Minsk', 'Minsk', 1955, 4, 'Apartment', 4, 3, 2, 1, 72, 44, 'B022', 'P024', 'Minsk'],
  ['LST026', 46800, '1a1/ac0e1a76f6ddf4cd84929052f6706.webp', 'https://realting.com/property-for-sale/thailand/mezhdunarodnoe-agentstvo-nedvizhimosti-habita/1518538', 'Thailand', 'Phuket Province', 'Phuket', 2023, 8, 'Apartment', 4, 2, 1, 1, 35, 35, 'B023', 'P026', 'Phuket'],
  ['LST027', 159000, '0ea/d9cb8220ff1d8becfa66307a28bf6.webp', 'https://realting.com/property-for-sale/belarus/centr-nedvizhimost-7ya/1768046', 'Belarus', 'Minsk', 'Minsk', 2013, 16, 'Apartment', 2, 3, 2, 1, 100, 50, 'B024', 'P027', 'Minsk'],
  ['LST029', 240211, '3ce/90e912c4bd23d.webp', 'https://realting.com/property-for-sale/montenegro/md-realty/297669', 'Montenegro', 'Budva Municipality', 'Becici', 2015, 16, 'Apartment', 12, 2, 2, 1, 85, 85, 'B025', 'P029', 'Becici'],
  ['LST031', 288036, '492/0235b454fb6b7.webp', 'https://realting.com/property-for-sale/montenegro/dream-estates-montenegro/1271895', 'Montenegro', 'Kotor Municipality', 'Dobrota', 2015, 4, 'Apartment', 4, 2, 2, 2, 108, 108, 'B027', 'P031', 'Dobrota'],
  ['LST032', 263037, 'e7c/c99b7204c6681b0c1b7c7168e22d7.webp', 'https://realting.com/property-for-sale/montenegro/westhill-property-d-o-o/1748046', 'Montenegro', 'Kotor Municipality', 'Kotor', 2015, 4, 'Apartment', 4, 2, 2, 1, 78, 78, 'B028', 'P032', 'Kotor'],
  ['LST033', 321731, 'f10/ee6d903f83c41.webp', 'https://realting.com/property-for-sale/montenegro/md-realty/289454', 'Montenegro', 'Budva Municipality', 'Becici', 2015, 16, 'Apartment', 12, 2, 2, 2, 160, 160, 'B025', 'P033', 'Becici'],
  ['LST034', 271732, 'b14/e148aa6c79d33.webp', 'https://realting.com/property-for-sale/montenegro/tradegoria/1524289', 'Montenegro', 'Kotor Municipality', 'Kotor', 2015, 4, 'Apartment', 4, 2, 1, 1, 104, 104, 'B029', 'P034', 'Montenegro'],
  ['LST036', 258558, '73e/6d32408984ba34cb93071c325ded8.webp', 'https://realting.com/property-for-sale/montenegro/mnestate/1667409', 'Montenegro', 'Bar Municipality', 'Budva', 2018, 4, 'Apartment', 4, 3, 2, 2, 89, 50, 'B030', 'P036', 'Budva'],
  ['LST038', 325426, '638/e92cb852247cf.webp', 'https://realting.com/property-for-sale/montenegro/value-one/122505', 'Montenegro', 'Kotor Municipality', 'Risan', 2015, 1, 'Apartment', 1, 3, 2, 3, 110, 110, 'B031', 'P038', 'Risan'],
  ['LST039', 325547, '693/00ad73883b4c6c443a82295271dd4.webp', 'https://realting.com/property-for-sale/turkey/ip-puh-elena-yurevna/1758038', 'Turkey', 'Marmara Region', 'Cekmekoey', 2023, 3, 'Apartment', 2, 3, 2, 1, 154, 154, 'B032', 'P039', 'Cekmekoey'],
  ['LST040', 337000, '29c/8643985257cbf.webp', 'https://realting.com/property-for-sale/turkey/right-home-real-estate-consultancy/1273447', 'Turkey', 'Marmara Region', 'Istanbul', 2022, 3, 'Apartment', 2, 3, 3, 1, 210, 210, 'B033', 'P040', 'Istanbul'],
  ['LST041', 239124, '73c/58d4d3505d179a07c4c55203cf442.webp', 'https://realting.com/property-for-sale/turkey/inest-homes/1767952', 'Turkey', 'Aegean Region', 'Fethiye', 2024, 2, 'Villa', 2, 4, 2, 1, 220, 200, 'B034', 'P041', 'Fethiye'],
  ['LST042', 50607, 'dc0/1c93ef54243ab.webp', 'https://realting.com/property-for-sale/thailand/phuket-buy-house/768952', 'Thailand', 'Phuket Province', 'Phuket', 2022, 5, 'Condo', 3, 2, 1, 1, 31, 31, 'B035', 'P042', 'Phuket'],
  ['LST045', 259721, 'dab/5015aada4925b.webp', 'https://realting.com/property-for-sale/montenegro/victory-united-doo/1632634', 'Montenegro', 'Bar Municipality', 'Budva', 2018, 4, 'Apartment', 4, 3, 2, 1, 70, 70, 'B021', 'P045', 'Budva'],
  ['LST046', 233690, '638/d853413dac46f.webp', 'https://realting.com/property-for-sale/montenegro/md-realty/289424', 'Montenegro', 'Herceg Novi', 'Herceg Novi', 2015, 4, 'Apartment', 4, 2, 1, 1, 96, 96, 'B036', 'P046', 'Herceg Novi'],
  ['LST050', 309775, '75a/98c999b84a633.webp', 'https://realting.com/property-for-sale/montenegro/3-brd-consulting-doo/1250091', 'Montenegro', 'Bar Municipality', 'Budva', 2018, 4, 'Apartment', 3, 3, 2, 1, 77, 77, 'B021', 'P050', 'Budva'],
  ['LST051', 273000, '377/e3ea594867bbe314dd82bf31a3a3c.webp', 'https://realting.com/property-for-sale/montenegro/first-realty/1696478', 'Montenegro', 'Kotor Municipality', 'Morinj', 2015, 4, 'Apartment', 4, 3, 2, 2, 92, 92, 'B038', 'P051', 'Morinj'],
  ['LST055', 309775, 'bcd/8e88e3f62d1097988bb1a3a081e7b.webp', 'https://realting.com/property-for-sale/turkey/ip-puh-elena-yurevna/1707138', 'Turkey', 'Mediterranean Region', 'Mahmutlar', 2022, 3, 'Apartment', 2, 3, 2, 1, 96, 96, 'B039', 'P055', 'Mahmutlar'],
  ['LST056', 331789, 'b6b/1a949495e9293.webp', 'https://realting.com/property-for-sale/turkey/renaissance-estate/1542534', 'Turkey', 'Mediterranean Region', 'Alanya', 2007, 3, 'Apartment', 1, 4, 3, 2, 140, 140, 'B040', 'P056', 'Alanya'],
  ['LST057', 125000, 'e16/5a5e5041323f18df6c469d1e1cf94.webp', 'https://realting.com/uzbekistan/property/1767950', 'Uzbekistan', 'Tashkent', 'Tashkent', 2020, 8, 'Apartment', 3, 3, 1, 2, 85, 85, 'B041', 'P057', 'Tashkent'],
  ['LST058', 190000, 'c78/3960b5dc3b1d7222a9e7c23f36dc6.webp', 'https://realting.com/uzbekistan/property/1767896', 'Uzbekistan', 'Tashkent Region', 'Khanabad', 2020, 8, 'Apartment', 4, 2, 1, 1, 64, 64, 'B042', 'P058', 'Khanabad'],
  ['LST059', 55000, 'cfc/50d507a566115a016ae04d7ae7168.webp', 'https://realting.com/property-for-sale/thailand/rieltor-bez-granic/1716616', 'Thailand', 'Chon Buri Province', 'Pattaya', 2016, 20, 'Apartment', 1, 1, 1, 1, 24, 24, 'B043', 'P059', 'Pattaya'],
  ['LST060', 42437, '943/9afc8fc93f786ce2bdffddae20c79.webp', 'https://realting.com/property-for-sale/thailand/mezhdunarodnoe-agentstvo-nedvizhimosti-habita/1654724', 'Thailand', 'Chon Buri Province', 'Pattaya', 2023, 8, 'Apartment', 8, 1, 1, 1, 23, 23, 'B018', 'P060', 'Pattaya'],
  ['LST061', 42749, 'a44/bade8edafe6952405bf9165e34985.webp', 'https://realting.com/property-for-sale/thailand/mezhdunarodnoe-agentstvo-nedvizhimosti-habita/1674153', 'Thailand', 'Chon Buri Province', 'Pattaya', 2023, 8, 'Apartment', 8, 1, 1, 1, 24, 24, 'B018', 'P061', 'Pattaya'],
  ['LST1000', 864800, '87b/67960b9229216decf200460d37dca.webp', 'https://realting.com/property-for-sale/turkey/inest-homes/1767446', 'Turkey', 'Mediterranean Region', 'Kalkan', 2021, 2, 'Villa', 2, 3, 2, 1, 400, 368, 'B1000', 'P1000', 'Kalkan'],
  ['LST1001', 157600, '030/a115091710bbd90676afae0ffb1df.webp', 'https://realting.com/property-for-sale/turkey/fsbo/1766776', 'Turkey', 'Mediterranean Region', 'Antalya', 2019, 4, 'Apartment', 1, 2, 1, 1, 70, 64, 'B1001', 'P1001', 'Antalya'],
  ['LST1002', 103900, 'e9a/e061e09c8544dd3e449393b82e3b8.webp', 'https://realting.com/property-for-sale/thailand/alza-real-estate/1754337', 'Thailand', 'Chon Buri Province', 'Pattaya', 2014, 15, 'Apartment', 3, 3, 2, 1, 37, 34, 'B1002', 'P1002', 'Pattaya'],
  ['LST1003', 78400, '453/aa2f3e8c7387dd5f91d4271ecc4e0.webp', 'https://realting.com/property-for-sale/thailand/alza-real-estate/1754327', 'Thailand', 'Chon Buri Province', 'Pattaya', 2017, 7, 'Apartment', 3, 2, 1, 1, 43, 40, 'B1003', 'P1003', 'Pattaya'],
  ['LST1004', 30300, '16f/406c7a33e86a7ca2f5285bf817e47.webp', 'https://realting.com/property-for-sale/georgia/flatiko-llc/1765932', 'Georgia', 'Abkhazia', 'Batumi', 2014, 8, 'Apartment', 2, 2, 1, 1, 29, 27, 'B1004', 'P1004', 'Batumi'],
  ['LST1005', 268900, '9c8/6f1d74ccdc5e0d8153dbcbb49d147.webp', 'https://realting.com/property-for-sale/turkey/fsbo/1732620', 'Turkey', 'Mediterranean Region', 'Alanya', 1992, 1, 'Apartment', 1, 6, 5, 3, 216, 199, 'B1005', 'P1005', 'Alanya'],
  ['LST1006', 49600, 'b50/f4bbb75591310bcd8fa4a68e2564e.webp', 'https://realting.com/property-for-sale/thailand/alza-real-estate/1754393', 'Thailand', 'Chon Buri Province', 'Pattaya', 2008, 8, 'Apartment', 2, 2, 1, 1, 29, 27, 'B1006', 'P1006', 'Pattaya'],
  ['LST1007', 133400, 'dd6/fa8ca136c5c1.webp', 'https://realting.com/property-for-sale/montenegro/red-feniks-montenegro/1333002', 'Montenegro', 'Herceg Novi', 'Herceg Novi', 1994, 3, 'Apartment', 3, 2, 1, 1, 74, 68, 'B1007', 'P1007', 'Herceg Novi'],
  ['LST1008', 234100, '820/d3fabba126d2867aaba6a70a114d5.webp', 'https://realting.com/property-for-sale/montenegro/red-feniks-montenegro/1674799', 'Montenegro', 'Budva Municipality', 'Becici', 1991, 16, 'Apartment', 10, 3, 2, 1, 42, 39, 'B1008', 'P1008', 'Becici'],
  ['LST1009', 209200, '025/e2cc67847670bdedda8a544a3a9d2.webp', 'https://realting.com/property-for-sale/northern-cyprus/properties-and-partners/1721836', 'Northern Cyprus', 'Kyrenia District', 'Kyrenia', 2025, 1, 'Penthouse', 1, 2, 1, 1, 108, 99, 'B1009', 'P1009', 'Kyrenia'],
  ['LST1010', 351300, '18c/290243e0f845686631520ca403956.webp', 'https://realting.com/property-for-sale/montenegro/red-feniks-montenegro/1687621', 'Montenegro', 'Herceg Novi', 'Herceg Novi', 2010, 4, 'Apartment', 3, 2, 1, 1, 46, 42, 'B1010', 'P1010', 'Herceg Novi'],
  ['LST1011', 596000, '505/e192ec009e647b593aec02ff65274.webp', 'https://realting.com/property-for-sale/lithuania/crew-estate/1584940', 'Lithuania', 'Vilnius County', 'Vilnius', 2014, 4, 'House', 1, 4, 3, 2, 250, 230, 'B1011', 'P1011', 'Vilnius'],
  ['LST1012', 292100, '1c6/9af3546b68c741d16c5d0ec40a402.webp', 'https://realting.com/property-for-sale/belarus/ekspressnedvizhimost-rielt-roman/1684279', 'Belarus', 'Minsk District', 'Haranski sielski Saviet', 2006, 3, 'Cottage', 3, 2, 1, 1, 599, 551, 'B1012', 'P1012', 'Haranski sielski Saviet'],
  ['LST1013', 109700, '6e3/0b551cfb6bfe550b5a0f2fe96f10a.webp', 'https://realting.com/property-for-sale/united-arab-emirates/dda-real-estate/1733867', 'UAE', 'Dubai', 'Dubai', 2010, 5, 'Apartment', 2, 2, 1, 1, 35, 32, 'B1013', 'P1013', 'UAE'],
  ['LST1014', 252000, '08e/1d546e282854c28aa0458723d10ee.webp', 'https://realting.com/property-for-sale/czech-republic/kv-property-s-r-o/1720630', 'Czech Republic', 'Prague', 'Prague', 2006, 4, 'Apartment', 1, 4, 3, 2, 65, 60, 'B1014', 'P1014', 'Prague'],
  ['LST1015', 67000, '188/e572e268f2da2b07aebfba8610d7a.webp', 'https://realting.com/uzbekistan/property/1768138', 'Uzbekistan', 'Tashkent', 'Tashkent', 2000, 7, 'Apartment', 1, 2, 1, 1, 37, 34, 'B1015', 'P1015', 'Tashkent'],
  ['LST1016', 276500, '66a/f86207a2b18ae3ca5308808b5066e.webp', 'https://realting.com/property-for-sale/turkey/tekce-overseas/1731560', 'Turkey', 'Mediterranean Region', 'Alanya', 1999, 5, 'Penthouse', 2, 4, 3, 2, 132, 121, 'B1016', 'P1016', 'Alanya'],
  ['LST1017', 50700, 'd41/509389a6367c3874f38a2ae1ca934.webp', 'https://realting.com/property-for-sale/thailand/mezhdunarodnoe-agentstvo-nedvizhimosti-habita/1654716', 'Thailand', 'Chon Buri Province', 'Pattaya', 2022, 7, 'Apartment', 4, 3, 2, 1, 29, 27, 'B1017', 'P1017', 'Pattaya'],
  ['LST1018', 198500, '879/830a99c33c5b7.webp', 'https://realting.com/property-for-sale/montenegro/athos/852234', 'Montenegro', 'Podgorica Capital City', 'Podgorica', 2011, 4, 'Apartment', 2, 5, 4, 2, 128, 118, 'B1018', 'P1018', 'Podgorica'],
  ['LST1019', 304200, '909/2f9e68462f5d7c5c23d27ba0f2504.webp', 'https://realting.com/property-for-sale/turkey/stay-property/1638198', 'Turkey', 'Central Anatolia Region', 'Akarca', 2015, 2, 'Apartment', 1, 4, 3, 2, 123, 113, 'B1019', 'P1019', 'Akarca'],
  ['LST1020', 325500, '877/fad2272a68f.webp', 'https://realting.com/property-for-sale/montenegro/md-realty/298058', 'Montenegro', 'Bar Municipality', 'Budva', 2008, 4, 'Apartment', 2, 4, 3, 2, 54, 50, 'B1020', 'P1020', 'Budva'],
  ['LST1021', 98800, 'd92/7f86997a514b043e5336faad30f3a.webp', 'https://realting.com/property-for-sale/belarus/centr-nedvizhimost-7ya/1768043', 'Belarus', 'Minsk', 'Minsk', 1950, 3, 'Apartment', 3, 2, 1, 1, 69, 63, 'B1021', 'P1021', 'Minsk'],
  ['LST1022', 44000, '1a1/ac0e1a76f6ddf4cd84929052f6706.webp', 'https://realting.com/property-for-sale/thailand/mezhdunarodnoe-agentstvo-nedvizhimosti-habita/1518538', 'Thailand', 'Phuket Province', 'Phuket', 2007, 8, 'Apartment', 3, 2, 1, 1, 28, 26, 'B1022', 'P1022', 'Phuket'],
  ['LST1023', 170100, '0ea/d9cb8220ff1d8becfa66307a28bf6.webp', 'https://realting.com/property-for-sale/belarus/centr-nedvizhimost-7ya/1768046', 'Belarus', 'Minsk', 'Minsk', 1994, 15, 'Apartment', 1, 4, 3, 2, 108, 99, 'B1023', 'P1023', 'Minsk'],
  ['LST1024', 288300, '3ce/90e912c4bd23d.webp', 'https://realting.com/property-for-sale/montenegro/md-realty/297669', 'Montenegro', 'Budva Municipality', 'Becici', 1993, 16, 'Apartment', 12, 2, 1, 1, 78, 72, 'B1024', 'P1024', 'Becici'],
  ['LST1025', 253500, '492/0235b454fb6b7.webp', 'https://realting.com/property-for-sale/montenegro/dream-estates-montenegro/1271895', 'Montenegro', 'Kotor Municipality', 'Dobrota', 2015, 3, 'Apartment', 3, 3, 2, 1, 130, 120, 'B1025', 'P1025', 'Dobrota'],
  ['LST1026', 265700, 'e7c/c99b7204c6681b0c1b7c7168e22d7.webp', 'https://realting.com/property-for-sale/montenegro/westhill-property-d-o-o/1748046', 'Montenegro', 'Kotor Municipality', 'Kotor', 2012, 4, 'Apartment', 2, 4, 3, 2, 81, 75, 'B1026', 'P1026', 'Kotor'],
  ['LST1027', 366800, 'f10/ee6d903f83c41.webp', 'https://realting.com/property-for-sale/montenegro/md-realty/289454', 'Montenegro', 'Budva Municipality', 'Becici', 2009, 15, 'Apartment', 12, 2, 1, 1, 141, 130, 'B1027', 'P1027', 'Becici'],
  ['LST1028', 222800, 'b14/e148aa6c79d33.webp', 'https://realting.com/property-for-sale/montenegro/tradegoria/1524289', 'Montenegro', 'Kotor Municipality', 'Kotor', 2006, 4, 'Apartment', 3, 2, 1, 1, 121, 111, 'B1028', 'P1028', 'Montenegro'],
  ['LST1029', 245600, '73e/6d32408984ba34cb93071c325ded8.webp', 'https://realting.com/property-for-sale/montenegro/mnestate/1667409', 'Montenegro', 'Bar Municipality', 'Budva', 2006, 3, 'Apartment', 2, 4, 3, 2, 89, 82, 'B1029', 'P1029', 'Budva'],
  ['LST1030', 351500, '638/e92cb852247cf.webp', 'https://realting.com/property-for-sale/montenegro/value-one/122505', 'Montenegro', 'Kotor Municipality', 'Risan', 2000, 1, 'Apartment', 1, 2, 1, 1, 92, 85, 'B1030', 'P1030', 'Risan'],
  ['LST1031', 393900, '693/00ad73883b4c6c443a82295271dd4.webp', 'https://realting.com/property-for-sale/turkey/ip-puh-elena-yurevna/1758038', 'Turkey', 'Marmara Region', 'Cekmekoey', 2005, 2, 'Apartment', 1, 3, 2, 1, 172, 158, 'B1031', 'P1031', 'Cekmekoey'],
  ['LST1032', 299900, '29c/8643985257cbf.webp', 'https://realting.com/property-for-sale/turkey/right-home-real-estate-consultancy/1273447', 'Turkey', 'Marmara Region', 'Istanbul', 2001, 3, 'Apartment', 1, 5, 4, 2, 202, 186, 'B1032', 'P1032', 'Istanbul'],
  ['LST1033', 243900, '73c/58d4d3505d179a07c4c55203cf442.webp', 'https://realting.com/property-for-sale/turkey/inest-homes/1767952', 'Turkey', 'Aegean Region', 'Fethiye', 2000, 1, 'Villa', 1, 2, 1, 1, 176, 162, 'B1033', 'P1033', 'Fethiye'],
  ['LST1034', 58200, 'dc0/1c93ef54243ab.webp', 'https://realting.com/property-for-sale/thailand/phuket-buy-house/768952', 'Thailand', 'Phuket Province', 'Phuket', 2020, 5, 'Condo', 2, 2, 1, 1, 33, 30, 'B1034', 'P1034', 'Phuket'],
  ['LST1035', 215600, 'dab/5015aada4925b.webp', 'https://realting.com/property-for-sale/montenegro/victory-united-doo/1632634', 'Montenegro', 'Bar Municipality', 'Budva', 2013, 3, 'Apartment', 2, 4, 3, 2, 64, 59, 'B1035', 'P1035', 'Budva'],
  ['LST1036', 224300, '638/d853413dac46f.webp', 'https://realting.com/property-for-sale/montenegro/md-realty/289424', 'Montenegro', 'Herceg Novi', 'Herceg Novi', 2007, 4, 'Apartment', 4, 2, 1, 1, 115, 106, 'B1036', 'P1036', 'Herceg Novi'],
  ['LST1037', 337700, '75a/98c999b84a633.webp', 'https://realting.com/property-for-sale/montenegro/3-brd-consulting-doo/1250091', 'Montenegro', 'Bar Municipality', 'Budva', 2007, 3, 'Apartment', 2, 3, 2, 1, 80, 74, 'B1037', 'P1037', 'Budva'],
  ['LST1038', 333100, '377/e3ea594867bbe314dd82bf31a3a3c.webp', 'https://realting.com/property-for-sale/montenegro/first-realty/1696478', 'Montenegro', 'Kotor Municipality', 'Morinj', 2001, 4, 'Apartment', 2, 4, 3, 2, 81, 75, 'B1038', 'P1038', 'Morinj'],
  ['LST1039', 278800, 'bcd/8e88e3f62d1097988bb1a3a081e7b.webp', 'https://realting.com/property-for-sale/turkey/ip-puh-elena-yurevna/1707138', 'Turkey', 'Mediterranean Region', 'Mahmutlar', 2005, 2, 'Apartment', 2, 2, 1, 1, 111, 102, 'B1039', 'P1039', 'Mahmutlar'],
  ['LST1040', 341700, 'b6b/1a949495e9293.webp', 'https://realting.com/property-for-sale/turkey/renaissance-estate/1542534', 'Turkey', 'Mediterranean Region', 'Alanya', 1987, 3, 'Apartment', 1, 4, 3, 2, 140, 129, 'B1040', 'P1040', 'Alanya'],
  ['LST1041', 145000, 'e16/5a5e5041323f18df6c469d1e1cf94.webp', 'https://realting.com/uzbekistan/property/1767950', 'Uzbekistan', 'Tashkent', 'Tashkent', 1997, 7, 'Apartment', 1, 3, 2, 1, 71, 65, 'B1041', 'P1041', 'Tashkent'],
  ['LST1042', 159600, 'c78/3960b5dc3b1d7222a9e7c23f36dc6.webp', 'https://realting.com/uzbekistan/property/1767896', 'Uzbekistan', 'Tashkent Region', 'Khanabad', 2019, 8, 'Apartment', 4, 2, 1, 1, 72, 66, 'B1042', 'P1042', 'Khanabad'],
  ['LST1043', 53400, 'cfc/50d507a566115a016ae04d7ae7168.webp', 'https://realting.com/property-for-sale/thailand/rieltor-bez-granic/1716616', 'Thailand', 'Chon Buri Province', 'Pattaya', 2012, 19, 'Apartment', 1, 2, 1, 1, 23, 21, 'B1043', 'P1043', 'Pattaya'],
  ['LST1044', 46700, '943/9afc8fc93f786ce2bdffddae20c79.webp', 'https://realting.com/property-for-sale/thailand/mezhdunarodnoe-agentstvo-nedvizhimosti-habita/1654724', 'Thailand', 'Chon Buri Province', 'Pattaya', 2016, 8, 'Apartment', 6, 3, 2, 1, 18, 17, 'B1044', 'P1044', 'Pattaya'],
  ['LST1045', 33300, 'a44/bade8edafe6952405bf9165e34985.webp', 'https://realting.com/property-for-sale/thailand/mezhdunarodnoe-agentstvo-nedvizhimosti-habita/1674153', 'Thailand', 'Chon Buri Province', 'Pattaya', 2013, 7, 'Apartment', 7, 2, 1, 1, 26, 24, 'B1045', 'P1045', 'Pattaya'],
  ['LST1046', 1008900, '87b/67960b9229216decf200460d37dca.webp', 'https://realting.com/property-for-sale/turkey/inest-homes/1767446', 'Turkey', 'Mediterranean Region', 'Kalkan', 2008, 2, 'Villa', 1, 4, 3, 2, 460, 423, 'B1046', 'P1046', 'Kalkan'],
  ['LST1047', 180100, '030/a115091710bbd90676afae0ffb1df.webp', 'https://realting.com/property-for-sale/turkey/fsbo/1766776', 'Turkey', 'Mediterranean Region', 'Antalya', 2006, 4, 'Apartment', 1, 3, 2, 1, 78, 72, 'B1047', 'P1047', 'Antalya'],
  ['LST1048', 116900, 'e9a/e061e09c8544dd3e449393b82e3b8.webp', 'https://realting.com/property-for-sale/thailand/alza-real-estate/1754337', 'Thailand', 'Chon Buri Province', 'Pattaya', 2001, 15, 'Apartment', 5, 2, 1, 1, 42, 39, 'B1048', 'P1048', 'Pattaya'],
  ['LST1049', 57000, '453/aa2f3e8c7387dd5f91d4271ecc4e0.webp', 'https://realting.com/property-for-sale/thailand/alza-real-estate/1754327', 'Thailand', 'Chon Buri Province', 'Pattaya', 2004, 7, 'Apartment', 2, 3, 2, 1, 32, 29, 'B1049', 'P1049', 'Pattaya'],
  ['LST1050', 34900, '16f/406c7a33e86a7ca2f5285bf817e47.webp', 'https://realting.com/property-for-sale/georgia/flatiko-llc/1765932', 'Georgia', 'Abkhazia', 'Batumi', 2026, 8, 'Apartment', 1, 3, 2, 1, 32, 29, 'B1050', 'P1050', 'Batumi'],
  ['LST1051', 304600, '9c8/6f1d74ccdc5e0d8153dbcbb49d147.webp', 'https://realting.com/property-for-sale/turkey/fsbo/1732620', 'Turkey', 'Mediterranean Region', 'Alanya', 2004, 1, 'Apartment', 1, 4, 3, 2, 245, 225, 'B1051', 'P1051', 'Alanya'],
  ['LST1052', 35300, 'b50/f4bbb75591310bcd8fa4a68e2564e.webp', 'https://realting.com/property-for-sale/thailand/alza-real-estate/1754393', 'Thailand', 'Chon Buri Province', 'Pattaya', 2020, 8, 'Apartment', 1, 2, 1, 1, 21, 19, 'B1052', 'P1052', 'Pattaya'],
  ['LST1053', 155400, 'dd6/fa8ca136c5c1.webp', 'https://realting.com/property-for-sale/montenegro/red-feniks-montenegro/1333002', 'Montenegro', 'Herceg Novi', 'Herceg Novi', 2006, 3, 'Apartment', 2, 3, 2, 1, 83, 76, 'B1053', 'P1053', 'Herceg Novi'],
  ['LST1054', 267100, '820/d3fabba126d2867aaba6a70a114d5.webp', 'https://realting.com/property-for-sale/montenegro/red-feniks-montenegro/1674799', 'Montenegro', 'Budva Municipality', 'Becici', 2003, 16, 'Apartment', 12, 2, 1, 1, 48, 44, 'B1054', 'P1054', 'Becici'],
  ['LST1055', 235100, '025/e2cc67847670bdedda8a544a3a9d2.webp', 'https://realting.com/property-for-sale/northern-cyprus/properties-and-partners/1721836', 'Northern Cyprus', 'Kyrenia District', 'Kyrenia', 2012, 1, 'Penthouse', 1, 2, 1, 1, 77, 71, 'B1055', 'P1055', 'Kyrenia'],
  ['LST1056', 256000, '18c/290243e0f845686631520ca403956.webp', 'https://realting.com/property-for-sale/montenegro/red-feniks-montenegro/1687621', 'Montenegro', 'Herceg Novi', 'Herceg Novi', 1997, 4, 'Apartment', 2, 3, 2, 1, 52, 48, 'B1056', 'P1056', 'Herceg Novi'],
  ['LST1057', 686100, '505/e192ec009e647b593aec02ff65274.webp', 'https://realting.com/property-for-sale/lithuania/crew-estate/1584940', 'Lithuania', 'Vilnius County', 'Vilnius', 2001, 4, 'House', 3, 2, 1, 1, 287, 264, 'B1057', 'P1057', 'Vilnius'],
  ['LST1058', 330400, '1c6/9af3546b68c741d16c5d0ec40a402.webp', 'https://realting.com/property-for-sale/belarus/ekspressnedvizhimost-rielt-roman/1684279', 'Belarus', 'Minsk District', 'Haranski sielski Saviet', 1993, 3, 'Cottage', 2, 3, 2, 1, 666, 613, 'B1058', 'P1058', 'Haranski sielski Saviet'],
  ['LST1059', 78300, '6e3/0b551cfb6bfe550b5a0f2fe96f10a.webp', 'https://realting.com/property-for-sale/united-arab-emirates/dda-real-estate/1733867', 'UAE', 'Dubai', 'Dubai', 2022, 5, 'Apartment', 1, 3, 2, 1, 40, 37, 'B1059', 'P1059', 'UAE'],
  ['LST1060', 292900, '08e/1d546e282854c28aa0458723d10ee.webp', 'https://realting.com/property-for-sale/czech-republic/kv-property-s-r-o/1720630', 'Czech Republic', 'Prague', 'Prague', 2018, 4, 'Apartment', 2, 2, 1, 1, 48, 44, 'B1060', 'P1060', 'Prague'],
  ['LST1061', 76300, '188/e572e268f2da2b07aebfba8610d7a.webp', 'https://realting.com/uzbekistan/property/1768138', 'Uzbekistan', 'Tashkent', 'Tashkent', 2012, 7, 'Apartment', 1, 2, 1, 1, 42, 39, 'B1061', 'P1061', 'Tashkent'],
  ['LST1062', 310400, '66a/f86207a2b18ae3ca5308808b5066e.webp', 'https://realting.com/property-for-sale/turkey/tekce-overseas/1731560', 'Turkey', 'Mediterranean Region', 'Alanya', 2011, 5, 'Penthouse', 1, 5, 4, 2, 150, 138, 'B1062', 'P1062', 'Alanya'],
  ['LST1063', 37100, 'd41/509389a6367c3874f38a2ae1ca934.webp', 'https://realting.com/property-for-sale/thailand/mezhdunarodnoe-agentstvo-nedvizhimosti-habita/1654716', 'Thailand', 'Chon Buri Province', 'Pattaya', 2009, 7, 'Apartment', 6, 2, 1, 1, 21, 19, 'B1063', 'P1063', 'Pattaya'],
  ['LST1064', 228100, '879/830a99c33c5b7.webp', 'https://realting.com/property-for-sale/montenegro/athos/852234', 'Montenegro', 'Podgorica Capital City', 'Podgorica', 1998, 4, 'Apartment', 1, 6, 5, 3, 143, 132, 'B1064', 'P1064', 'Podgorica'],
  ['LST1065', 343700, '909/2f9e68462f5d7c5c23d27ba0f2504.webp', 'https://realting.com/property-for-sale/turkey/stay-property/1638198', 'Turkey', 'Central Anatolia Region', 'Akarca', 2002, 2, 'Apartment', 1, 5, 4, 2, 141, 130, 'B1065', 'P1065', 'Akarca'],
  ['LST1066', 233300, '877/fad2272a68f.webp', 'https://realting.com/property-for-sale/montenegro/md-realty/298058', 'Montenegro', 'Bar Municipality', 'Budva', 1995, 4, 'Apartment', 4, 2, 1, 1, 38, 35, 'B1066', 'P1066', 'Budva'],
  ['LST1067', 114700, 'd92/7f86997a514b043e5336faad30f3a.webp', 'https://realting.com/property-for-sale/belarus/centr-nedvizhimost-7ya/1768043', 'Belarus', 'Minsk', 'Minsk', 1954, 3, 'Apartment', 3, 3, 2, 1, 78, 72, 'B1067', 'P1067', 'Minsk'],
  ['LST1068', 50100, '1a1/ac0e1a76f6ddf4cd84929052f6706.webp', 'https://realting.com/property-for-sale/thailand/mezhdunarodnoe-agentstvo-nedvizhimosti-habita/1518538', 'Thailand', 'Phuket Province', 'Phuket', 2019, 8, 'Apartment', 2, 3, 2, 1, 32, 29, 'B1068', 'P1068', 'Phuket'],
  ['LST1069', 190800, '0ea/d9cb8220ff1d8becfa66307a28bf6.webp', 'https://realting.com/property-for-sale/belarus/centr-nedvizhimost-7ya/1768046', 'Belarus', 'Minsk', 'Minsk', 2006, 15, 'Apartment', 2, 2, 1, 1, 120, 110, 'B1069', 'P1069', 'Minsk'],
  ['LST1070', 211400, '3ce/90e912c4bd23d.webp', 'https://realting.com/property-for-sale/montenegro/md-realty/297669', 'Montenegro', 'Budva Municipality', 'Becici', 2005, 16, 'Apartment', 11, 3, 2, 1, 88, 81, 'B1070', 'P1070', 'Becici'],
  ['LST1071', 290900, '492/0235b454fb6b7.webp', 'https://realting.com/property-for-sale/montenegro/dream-estates-montenegro/1271895', 'Montenegro', 'Kotor Municipality', 'Dobrota', 2002, 3, 'Apartment', 2, 4, 3, 2, 95, 87, 'B1071', 'P1071', 'Dobrota'],
  ['LST1072', 299900, 'e7c/c99b7204c6681b0c1b7c7168e22d7.webp', 'https://realting.com/property-for-sale/montenegro/westhill-property-d-o-o/1748046', 'Montenegro', 'Kotor Municipality', 'Kotor', 1999, 4, 'Apartment', 4, 2, 1, 1, 90, 83, 'B1072', 'P1072', 'Kotor'],
  ['LST1073', 263800, 'f10/ee6d903f83c41.webp', 'https://realting.com/property-for-sale/montenegro/md-realty/289454', 'Montenegro', 'Budva Municipality', 'Becici', 1996, 15, 'Apartment', 11, 3, 2, 1, 160, 147, 'B1073', 'P1073', 'Becici'],
  ['LST1074', 258100, 'b14/e148aa6c79d33.webp', 'https://realting.com/property-for-sale/montenegro/tradegoria/1524289', 'Montenegro', 'Kotor Municipality', 'Kotor', 1993, 4, 'Apartment', 2, 3, 2, 1, 87, 80, 'B1074', 'P1074', 'Montenegro'],
  ['LST1075', 279200, '73e/6d32408984ba34cb93071c325ded8.webp', 'https://realting.com/property-for-sale/montenegro/mnestate/1667409', 'Montenegro', 'Bar Municipality', 'Budva', 2018, 3, 'Apartment', 3, 2, 1, 1, 100, 92, 'B1075', 'P1075', 'Budva'],
  ['LST1076', 393800, '638/e92cb852247cf.webp', 'https://realting.com/property-for-sale/montenegro/value-one/122505', 'Montenegro', 'Kotor Municipality', 'Risan', 2012, 1, 'Apartment', 1, 3, 2, 1, 106, 98, 'B1076', 'P1076', 'Risan'],
  ['LST1077', 289700, '693/00ad73883b4c6c443a82295271dd4.webp', 'https://realting.com/property-for-sale/turkey/ip-puh-elena-yurevna/1758038', 'Turkey', 'Marmara Region', 'Cekmekoey', 2017, 2, 'Apartment', 1, 4, 3, 2, 123, 113, 'B1077', 'P1077', 'Cekmekoey'],
  ['LST1078', 343700, '29c/8643985257cbf.webp', 'https://realting.com/property-for-sale/turkey/right-home-real-estate-consultancy/1273447', 'Turkey', 'Marmara Region', 'Istanbul', 2013, 3, 'Apartment', 2, 3, 2, 1, 227, 209, 'B1078', 'P1078', 'Istanbul'],
  ['LST1079', 275000, '73c/58d4d3505d179a07c4c55203cf442.webp', 'https://realting.com/property-for-sale/turkey/inest-homes/1767952', 'Turkey', 'Aegean Region', 'Fethiye', 2012, 1, 'Villa', 1, 3, 2, 1, 202, 186, 'B1079', 'P1079', 'Fethiye'],
  ['LST1080', 42000, 'dc0/1c93ef54243ab.webp', 'https://realting.com/property-for-sale/thailand/phuket-buy-house/768952', 'Thailand', 'Phuket Province', 'Phuket', 2007, 5, 'Condo', 1, 3, 2, 1, 37, 34, 'B1080', 'P1080', 'Phuket'],
  ['LST1081', 249300, 'dab/5015aada4925b.webp', 'https://realting.com/property-for-sale/montenegro/victory-united-doo/1632634', 'Montenegro', 'Bar Municipality', 'Budva', 2000, 3, 'Apartment', 3, 2, 1, 1, 73, 67, 'B1081', 'P1081', 'Budva'],
  ['LST1082', 254700, '638/d853413dac46f.webp', 'https://realting.com/property-for-sale/montenegro/md-realty/289424', 'Montenegro', 'Herceg Novi', 'Herceg Novi', 1994, 4, 'Apartment', 3, 2, 1, 1, 84, 77, 'B1082', 'P1082', 'Herceg Novi'],
  ['LST1083', 377900, '75a/98c999b84a633.webp', 'https://realting.com/property-for-sale/montenegro/3-brd-consulting-doo/1250091', 'Montenegro', 'Bar Municipality', 'Budva', 1994, 3, 'Apartment', 1, 4, 3, 2, 89, 82, 'B1083', 'P1083', 'Budva'],
  ['LST1084', 245700, '377/e3ea594867bbe314dd82bf31a3a3c.webp', 'https://realting.com/property-for-sale/montenegro/first-realty/1696478', 'Montenegro', 'Kotor Municipality', 'Morinj', 2013, 4, 'Apartment', 4, 2, 1, 1, 92, 85, 'B1084', 'P1084', 'Morinj'],
  ['LST1085', 319100, 'bcd/8e88e3f62d1097988bb1a3a081e7b.webp', 'https://realting.com/property-for-sale/turkey/ip-puh-elena-yurevna/1707138', 'Turkey', 'Mediterranean Region', 'Mahmutlar', 2017, 2, 'Apartment', 1, 3, 2, 1, 81, 75, 'B1085', 'P1085', 'Mahmutlar'],
  ['LST1086', 384900, 'b6b/1a949495e9293.webp', 'https://realting.com/property-for-sale/turkey/renaissance-estate/1542534', 'Turkey', 'Mediterranean Region', 'Alanya', 1999, 3, 'Apartment', 1, 5, 4, 2, 157, 144, 'B1086', 'P1086', 'Alanya'],
  ['LST1087', 105000, 'e16/5a5e5041323f18df6c469d1e1cf94.webp', 'https://realting.com/uzbekistan/property/1767950', 'Uzbekistan', 'Tashkent', 'Tashkent', 2009, 7, 'Apartment', 3, 2, 1, 1, 82, 75, 'B1087', 'P1087', 'Tashkent'],
  ['LST1088', 184300, 'c78/3960b5dc3b1d7222a9e7c23f36dc6.webp', 'https://realting.com/uzbekistan/property/1767896', 'Uzbekistan', 'Tashkent Region', 'Khanabad', 2006, 8, 'Apartment', 3, 2, 1, 1, 51, 47, 'B1088', 'P1088', 'Khanabad'],
  ['LST1089', 60500, 'cfc/50d507a566115a016ae04d7ae7168.webp', 'https://realting.com/property-for-sale/thailand/rieltor-bez-granic/1716616', 'Thailand', 'Chon Buri Province', 'Pattaya', 1999, 19, 'Apartment', 1, 3, 2, 1, 26, 24, 'B1089', 'P1089', 'Pattaya'],
  ['LST1090', 33100, '943/9afc8fc93f786ce2bdffddae20c79.webp', 'https://realting.com/property-for-sale/thailand/mezhdunarodnoe-agentstvo-nedvizhimosti-habita/1654724', 'Thailand', 'Chon Buri Province', 'Pattaya', 2003, 8, 'Apartment', 8, 2, 1, 1, 21, 19, 'B1090', 'P1090', 'Pattaya'],
  ['LST1091', 38900, 'a44/bade8edafe6952405bf9165e34985.webp', 'https://realting.com/property-for-sale/thailand/mezhdunarodnoe-agentstvo-nedvizhimosti-habita/1674153', 'Thailand', 'Chon Buri Province', 'Pattaya', 2000, 7, 'Apartment', 7, 2, 1, 1, 29, 27, 'B1091', 'P1091', 'Pattaya'],
  ['LST1092', 1153000, '87b/67960b9229216decf200460d37dca.webp', 'https://realting.com/property-for-sale/turkey/inest-homes/1767446', 'Turkey', 'Mediterranean Region', 'Kalkan', 2020, 2, 'Villa', 1, 5, 4, 2, 520, 478, 'B1092', 'P1092', 'Kalkan'],
  ['LST1093', 202700, '030/a115091710bbd90676afae0ffb1df.webp', 'https://realting.com/property-for-sale/turkey/fsbo/1766776', 'Turkey', 'Mediterranean Region', 'Antalya', 2018, 4, 'Apartment', 2, 2, 1, 1, 57, 52, 'B1093', 'P1093', 'Antalya'],
  ['LST1094', 84900, 'e9a/e061e09c8544dd3e449393b82e3b8.webp', 'https://realting.com/property-for-sale/thailand/alza-real-estate/1754337', 'Thailand', 'Chon Buri Province', 'Pattaya', 2013, 15, 'Apartment', 4, 2, 1, 1, 46, 42, 'B1094', 'P1094', 'Pattaya'],
  ['LST1095', 65700, '453/aa2f3e8c7387dd5f91d4271ecc4e0.webp', 'https://realting.com/property-for-sale/thailand/alza-real-estate/1754327', 'Thailand', 'Chon Buri Province', 'Pattaya', 2016, 7, 'Apartment', 1, 4, 3, 2, 36, 33, 'B1095', 'P1095', 'Pattaya'],
  ['LST1096', 39500, '16f/406c7a33e86a7ca2f5285bf817e47.webp', 'https://realting.com/property-for-sale/georgia/flatiko-llc/1765932', 'Georgia', 'Abkhazia', 'Batumi', 2013, 8, 'Apartment', 3, 2, 1, 1, 24, 22, 'B1096', 'P1096', 'Batumi'],
  ['LST1097', 216800, '9c8/6f1d74ccdc5e0d8153dbcbb49d147.webp', 'https://realting.com/property-for-sale/turkey/fsbo/1732620', 'Turkey', 'Mediterranean Region', 'Alanya', 1991, 1, 'Apartment', 1, 5, 4, 2, 274, 252, 'B1097', 'P1097', 'Alanya'],
  ['LST1098', 41100, 'b50/f4bbb75591310bcd8fa4a68e2564e.webp', 'https://realting.com/property-for-sale/thailand/alza-real-estate/1754393', 'Thailand', 'Chon Buri Province', 'Pattaya', 2007, 8, 'Apartment', 1, 3, 2, 1, 24, 22, 'B1098', 'P1098', 'Pattaya'],
  ['LST1099', 177300, 'dd6/fa8ca136c5c1.webp', 'https://realting.com/property-for-sale/montenegro/red-feniks-montenegro/1333002', 'Montenegro', 'Herceg Novi', 'Herceg Novi', 1993, 3, 'Apartment', 3, 2, 1, 1, 59, 54, 'B1099', 'P1099', 'Herceg Novi'],
  ['LST1100', 300200, '820/d3fabba126d2867aaba6a70a114d5.webp', 'https://realting.com/property-for-sale/montenegro/red-feniks-montenegro/1674799', 'Montenegro', 'Budva Municipality', 'Becici', 2015, 16, 'Apartment', 11, 2, 1, 1, 54, 50, 'B1100', 'P1100', 'Becici'],
  ['LST1101', 171400, '025/e2cc67847670bdedda8a544a3a9d2.webp', 'https://realting.com/property-for-sale/northern-cyprus/properties-and-partners/1721836', 'Northern Cyprus', 'Kyrenia District', 'Kyrenia', 2024, 1, 'Penthouse', 1, 3, 2, 1, 88, 81, 'B1101', 'P1101', 'Kyrenia'],
  ['LST1102', 294700, '18c/290243e0f845686631520ca403956.webp', 'https://realting.com/property-for-sale/montenegro/red-feniks-montenegro/1687621', 'Montenegro', 'Herceg Novi', 'Herceg Novi', 2009, 4, 'Apartment', 4, 2, 1, 1, 58, 53, 'B1102', 'P1102', 'Herceg Novi'],
  ['LST1103', 776200, '505/e192ec009e647b593aec02ff65274.webp', 'https://realting.com/property-for-sale/lithuania/crew-estate/1584940', 'Lithuania', 'Vilnius County', 'Vilnius', 2013, 4, 'House', 2, 3, 2, 1, 324, 298, 'B1103', 'P1103', 'Vilnius'],
  ['LST1104', 236000, '1c6/9af3546b68c741d16c5d0ec40a402.webp', 'https://realting.com/property-for-sale/belarus/ekspressnedvizhimost-rielt-roman/1684279', 'Belarus', 'Minsk District', 'Haranski sielski Saviet', 2005, 3, 'Cottage', 1, 4, 3, 2, 488, 449, 'B1104', 'P1104', 'Haranski sielski Saviet'],
  ['LST1105', 91100, '6e3/0b551cfb6bfe550b5a0f2fe96f10a.webp', 'https://realting.com/property-for-sale/united-arab-emirates/dda-real-estate/1733867', 'UAE', 'Dubai', 'Dubai', 2009, 5, 'Apartment', 3, 2, 1, 1, 44, 40, 'B1105', 'P1105', 'UAE'],
  ['LST1106', 333900, '08e/1d546e282854c28aa0458723d10ee.webp', 'https://realting.com/property-for-sale/czech-republic/kv-property-s-r-o/1720630', 'Czech Republic', 'Prague', 'Prague', 2005, 4, 'Apartment', 1, 3, 2, 1, 54, 50, 'B1106', 'P1106', 'Prague'],
  ['LST1107', 85700, '188/e572e268f2da2b07aebfba8610d7a.webp', 'https://realting.com/uzbekistan/property/1768138', 'Uzbekistan', 'Tashkent', 'Tashkent', 1999, 7, 'Apartment', 1, 3, 2, 1, 30, 28, 'B1107', 'P1107', 'Tashkent'],
  ['LST1108', 227000, '66a/f86207a2b18ae3ca5308808b5066e.webp', 'https://realting.com/property-for-sale/turkey/tekce-overseas/1731560', 'Turkey', 'Mediterranean Region', 'Alanya', 1998, 5, 'Penthouse', 3, 3, 2, 1, 168, 155, 'B1108', 'P1108', 'Alanya'],
  ['LST1109', 42600, 'd41/509389a6367c3874f38a2ae1ca934.webp', 'https://realting.com/property-for-sale/thailand/mezhdunarodnoe-agentstvo-nedvizhimosti-habita/1654716', 'Thailand', 'Chon Buri Province', 'Pattaya', 2021, 7, 'Apartment', 5, 2, 1, 1, 24, 22, 'B1109', 'P1109', 'Pattaya'],
  ['LST1110', 257800, '879/830a99c33c5b7.webp', 'https://realting.com/property-for-sale/montenegro/athos/852234', 'Montenegro', 'Podgorica Capital City', 'Podgorica', 2010, 4, 'Apartment', 1, 7, 6, 3, 102, 94, 'B1110', 'P1110', 'Podgorica'],
  ['LST1111', 246400, '909/2f9e68462f5d7c5c23d27ba0f2504.webp', 'https://realting.com/property-for-sale/turkey/stay-property/1638198', 'Turkey', 'Central Anatolia Region', 'Akarca', 2014, 2, 'Apartment', 2, 3, 2, 1, 159, 146, 'B1111', 'P1111', 'Akarca'],
  ['LST1112', 270800, '877/fad2272a68f.webp', 'https://realting.com/property-for-sale/montenegro/md-realty/298058', 'Montenegro', 'Bar Municipality', 'Budva', 2007, 4, 'Apartment', 3, 3, 2, 1, 44, 40, 'B1112', 'P1112', 'Budva'],
  ['LST1113', 130500, 'd92/7f86997a514b043e5336faad30f3a.webp', 'https://realting.com/property-for-sale/belarus/centr-nedvizhimost-7ya/1768043', 'Belarus', 'Minsk', 'Minsk', 1950, 3, 'Apartment', 2, 4, 3, 2, 86, 79, 'B1113', 'P1113', 'Minsk'],
  ['LST1114', 56200, '1a1/ac0e1a76f6ddf4cd84929052f6706.webp', 'https://realting.com/property-for-sale/thailand/mezhdunarodnoe-agentstvo-nedvizhimosti-habita/1518538', 'Thailand', 'Phuket Province', 'Phuket', 2006, 8, 'Apartment', 4, 2, 1, 1, 36, 33, 'B1114', 'P1114', 'Phuket'],
  ['LST1115', 139900, '0ea/d9cb8220ff1d8becfa66307a28bf6.webp', 'https://realting.com/property-for-sale/belarus/centr-nedvizhimost-7ya/1768046', 'Belarus', 'Minsk', 'Minsk', 1993, 15, 'Apartment', 1, 3, 2, 1, 88, 81, 'B1115', 'P1115', 'Minsk'],
  ['LST1116', 242600, '3ce/90e912c4bd23d.webp', 'https://realting.com/property-for-sale/montenegro/md-realty/297669', 'Montenegro', 'Budva Municipality', 'Becici', 1992, 16, 'Apartment', 10, 4, 3, 2, 99, 91, 'B1116', 'P1116', 'Becici'],
  ['LST1117', 328400, '492/0235b454fb6b7.webp', 'https://realting.com/property-for-sale/montenegro/dream-estates-montenegro/1271895', 'Montenegro', 'Kotor Municipality', 'Dobrota', 2014, 3, 'Apartment', 3, 2, 1, 1, 108, 99, 'B1117', 'P1117', 'Dobrota'],
  ['LST1118', 215700, 'e7c/c99b7204c6681b0c1b7c7168e22d7.webp', 'https://realting.com/property-for-sale/montenegro/westhill-property-d-o-o/1748046', 'Montenegro', 'Kotor Municipality', 'Kotor', 2011, 4, 'Apartment', 3, 3, 2, 1, 66, 61, 'B1118', 'P1118', 'Kotor'],
  ['LST1119', 305600, 'f10/ee6d903f83c41.webp', 'https://realting.com/property-for-sale/montenegro/md-realty/289454', 'Montenegro', 'Budva Municipality', 'Becici', 2008, 15, 'Apartment', 10, 4, 3, 2, 179, 165, 'B1119', 'P1119', 'Becici'],
  ['LST1120', 293500, 'b14/e148aa6c79d33.webp', 'https://realting.com/property-for-sale/montenegro/tradegoria/1524289', 'Montenegro', 'Kotor Municipality', 'Kotor', 2005, 4, 'Apartment', 4, 2, 1, 1, 100, 92, 'B1120', 'P1120', 'Montenegro'],
  ['LST1121', 312900, '73e/6d32408984ba34cb93071c325ded8.webp', 'https://realting.com/property-for-sale/montenegro/mnestate/1667409', 'Montenegro', 'Bar Municipality', 'Budva', 2005, 3, 'Apartment', 3, 3, 2, 1, 71, 65, 'B1121', 'P1121', 'Budva'],
  ['LST1122', 289600, '638/e92cb852247cf.webp', 'https://realting.com/property-for-sale/montenegro/value-one/122505', 'Montenegro', 'Kotor Municipality', 'Risan', 1999, 1, 'Apartment', 1, 4, 3, 2, 119, 109, 'B1122', 'P1122', 'Risan'],
  ['LST1123', 332100, '693/00ad73883b4c6c443a82295271dd4.webp', 'https://realting.com/property-for-sale/turkey/ip-puh-elena-yurevna/1758038', 'Turkey', 'Marmara Region', 'Cekmekoey', 2004, 2, 'Apartment', 2, 2, 1, 1, 142, 131, 'B1123', 'P1123', 'Cekmekoey'],
  ['LST1124', 387500, '29c/8643985257cbf.webp', 'https://realting.com/property-for-sale/turkey/right-home-real-estate-consultancy/1273447', 'Turkey', 'Marmara Region', 'Istanbul', 2000, 3, 'Apartment', 1, 4, 3, 2, 252, 232, 'B1124', 'P1124', 'Istanbul'],
  ['LST1125', 198500, '73c/58d4d3505d179a07c4c55203cf442.webp', 'https://realting.com/property-for-sale/turkey/inest-homes/1767952', 'Turkey', 'Aegean Region', 'Fethiye', 2024, 1, 'Villa', 1, 4, 3, 2, 229, 211, 'B1125', 'P1125', 'Fethiye'],
  ['LST1126', 48600, 'dc0/1c93ef54243ab.webp', 'https://realting.com/property-for-sale/thailand/phuket-buy-house/768952', 'Thailand', 'Phuket Province', 'Phuket', 2019, 5, 'Condo', 3, 2, 1, 1, 27, 25, 'B1126', 'P1126', 'Phuket'],
  ['LST1127', 283100, 'dab/5015aada4925b.webp', 'https://realting.com/property-for-sale/montenegro/victory-united-doo/1632634', 'Montenegro', 'Bar Municipality', 'Budva', 2012, 3, 'Apartment', 3, 3, 2, 1, 81, 75, 'B1127', 'P1127', 'Budva'],
  ['LST1128', 285100, '638/d853413dac46f.webp', 'https://realting.com/property-for-sale/montenegro/md-realty/289424', 'Montenegro', 'Herceg Novi', 'Herceg Novi', 2006, 4, 'Apartment', 2, 3, 2, 1, 96, 88, 'B1128', 'P1128', 'Herceg Novi'],
  ['LST1129', 278800, '75a/98c999b84a633.webp', 'https://realting.com/property-for-sale/montenegro/3-brd-consulting-doo/1250091', 'Montenegro', 'Bar Municipality', 'Budva', 2006, 3, 'Apartment', 3, 2, 1, 1, 65, 60, 'B1129', 'P1129', 'Budva'],
  ['LST1130', 281200, '377/e3ea594867bbe314dd82bf31a3a3c.webp', 'https://realting.com/property-for-sale/montenegro/first-realty/1696478', 'Montenegro', 'Kotor Municipality', 'Morinj', 2000, 4, 'Apartment', 3, 3, 2, 1, 103, 95, 'B1130', 'P1130', 'Morinj'],
  ['LST1131', 359300, 'bcd/8e88e3f62d1097988bb1a3a081e7b.webp', 'https://realting.com/property-for-sale/turkey/ip-puh-elena-yurevna/1707138', 'Turkey', 'Mediterranean Region', 'Mahmutlar', 2004, 2, 'Apartment', 1, 4, 3, 2, 92, 85, 'B1131', 'P1131', 'Mahmutlar'],
  ['LST1132', 278700, 'b6b/1a949495e9293.webp', 'https://realting.com/property-for-sale/turkey/renaissance-estate/1542534', 'Turkey', 'Mediterranean Region', 'Alanya', 1986, 3, 'Apartment', 1, 3, 2, 1, 112, 103, 'B1132', 'P1132', 'Alanya'],
  ['LST1133', 121300, 'e16/5a5e5041323f18df6c469d1e1cf94.webp', 'https://realting.com/uzbekistan/property/1767950', 'Uzbekistan', 'Tashkent', 'Tashkent', 1996, 7, 'Apartment', 2, 2, 1, 1, 92, 85, 'B1133', 'P1133', 'Tashkent'],
  ['LST1134', 209000, 'c78/3960b5dc3b1d7222a9e7c23f36dc6.webp', 'https://realting.com/uzbekistan/property/1767896', 'Uzbekistan', 'Tashkent Region', 'Khanabad', 2018, 8, 'Apartment', 2, 3, 2, 1, 59, 54, 'B1134', 'P1134', 'Khanabad'],
  ['LST1135', 42900, 'cfc/50d507a566115a016ae04d7ae7168.webp', 'https://realting.com/property-for-sale/thailand/rieltor-bez-granic/1716616', 'Thailand', 'Chon Buri Province', 'Pattaya', 2011, 19, 'Apartment', 1, 2, 1, 1, 29, 27, 'B1135', 'P1135', 'Pattaya'],
  ['LST1136', 38600, '943/9afc8fc93f786ce2bdffddae20c79.webp', 'https://realting.com/property-for-sale/thailand/mezhdunarodnoe-agentstvo-nedvizhimosti-habita/1654724', 'Thailand', 'Chon Buri Province', 'Pattaya', 2015, 8, 'Apartment', 7, 2, 1, 1, 24, 22, 'B1136', 'P1136', 'Pattaya'],
  ['LST1137', 44500, 'a44/bade8edafe6952405bf9165e34985.webp', 'https://realting.com/property-for-sale/thailand/mezhdunarodnoe-agentstvo-nedvizhimosti-habita/1674153', 'Thailand', 'Chon Buri Province', 'Pattaya', 2012, 7, 'Apartment', 6, 3, 2, 1, 21, 19, 'B1137', 'P1137', 'Pattaya'],
  ['LST1138', 1297100, '87b/67960b9229216decf200460d37dca.webp', 'https://realting.com/property-for-sale/turkey/inest-homes/1767446', 'Turkey', 'Mediterranean Region', 'Kalkan', 2007, 2, 'Villa', 2, 3, 2, 1, 580, 534, 'B1138', 'P1138', 'Kalkan'],
  ['LST1139', 147200, '030/a115091710bbd90676afae0ffb1df.webp', 'https://realting.com/property-for-sale/turkey/fsbo/1766776', 'Turkey', 'Mediterranean Region', 'Antalya', 2005, 4, 'Apartment', 1, 2, 1, 1, 65, 60, 'B1139', 'P1139', 'Antalya'],
  ['LST1140', 97900, 'e9a/e061e09c8544dd3e449393b82e3b8.webp', 'https://realting.com/property-for-sale/thailand/alza-real-estate/1754337', 'Thailand', 'Chon Buri Province', 'Pattaya', 2000, 15, 'Apartment', 3, 3, 2, 1, 34, 31, 'B1140', 'P1140', 'Pattaya'],
  ['LST1141', 74400, '453/aa2f3e8c7387dd5f91d4271ecc4e0.webp', 'https://realting.com/property-for-sale/thailand/alza-real-estate/1754327', 'Thailand', 'Chon Buri Province', 'Pattaya', 2003, 7, 'Apartment', 3, 2, 1, 1, 40, 37, 'B1141', 'P1141', 'Pattaya'],
  ['LST1142', 28100, '16f/406c7a33e86a7ca2f5285bf817e47.webp', 'https://realting.com/property-for-sale/georgia/flatiko-llc/1765932', 'Georgia', 'Abkhazia', 'Batumi', 2025, 8, 'Apartment', 2, 2, 1, 1, 27, 25, 'B1142', 'P1142', 'Batumi'],
  ['LST1143', 252500, '9c8/6f1d74ccdc5e0d8153dbcbb49d147.webp', 'https://realting.com/property-for-sale/turkey/fsbo/1732620', 'Turkey', 'Mediterranean Region', 'Alanya', 2003, 1, 'Apartment', 1, 6, 5, 3, 196, 180, 'B1143', 'P1143', 'Alanya'],
  ['LST1144', 46900, 'b50/f4bbb75591310bcd8fa4a68e2564e.webp', 'https://realting.com/property-for-sale/thailand/alza-real-estate/1754393', 'Thailand', 'Chon Buri Province', 'Pattaya', 2019, 8, 'Apartment', 2, 2, 1, 1, 27, 25, 'B1144', 'P1144', 'Pattaya'],
  ['LST1145', 199300, 'dd6/fa8ca136c5c1.webp', 'https://realting.com/property-for-sale/montenegro/red-feniks-montenegro/1333002', 'Montenegro', 'Herceg Novi', 'Herceg Novi', 2005, 3, 'Apartment', 3, 2, 1, 1, 68, 63, 'B1145', 'P1145', 'Herceg Novi'],
  ['LST1146', 218800, '820/d3fabba126d2867aaba6a70a114d5.webp', 'https://realting.com/property-for-sale/montenegro/red-feniks-montenegro/1674799', 'Montenegro', 'Budva Municipality', 'Becici', 2002, 16, 'Apartment', 10, 3, 2, 1, 60, 55, 'B1146', 'P1146', 'Becici'],
  ['LST1147', 197300, '025/e2cc67847670bdedda8a544a3a9d2.webp', 'https://realting.com/property-for-sale/northern-cyprus/properties-and-partners/1721836', 'Northern Cyprus', 'Kyrenia District', 'Kyrenia', 2011, 1, 'Penthouse', 1, 2, 1, 1, 100, 92, 'B1147', 'P1147', 'Kyrenia'],
  ['LST1148', 333400, '18c/290243e0f845686631520ca403956.webp', 'https://realting.com/property-for-sale/montenegro/red-feniks-montenegro/1687621', 'Montenegro', 'Herceg Novi', 'Herceg Novi', 1996, 4, 'Apartment', 3, 2, 1, 1, 42, 39, 'B1148', 'P1148', 'Herceg Novi'],
  ['LST1149', 554400, '505/e192ec009e647b593aec02ff65274.webp', 'https://realting.com/property-for-sale/lithuania/crew-estate/1584940', 'Lithuania', 'Vilnius County', 'Vilnius', 2000, 4, 'House', 1, 4, 3, 2, 362, 333, 'B1149', 'P1149', 'Vilnius'],
  ['LST1150', 274400, '1c6/9af3546b68c741d16c5d0ec40a402.webp', 'https://realting.com/property-for-sale/belarus/ekspressnedvizhimost-rielt-roman/1684279', 'Belarus', 'Minsk District', 'Haranski sielski Saviet', 2017, 3, 'Cottage', 3, 2, 1, 1, 555, 511, 'B1150', 'P1150', 'Haranski sielski Saviet'],
  ['LST1151', 103800, '6e3/0b551cfb6bfe550b5a0f2fe96f10a.webp', 'https://realting.com/property-for-sale/united-arab-emirates/dda-real-estate/1733867', 'UAE', 'Dubai', 'Dubai', 2021, 5, 'Apartment', 2, 2, 1, 1, 32, 29, 'B1151', 'P1151', 'UAE'],
  ['LST1152', 374800, '08e/1d546e282854c28aa0458723d10ee.webp', 'https://realting.com/property-for-sale/czech-republic/kv-property-s-r-o/1720630', 'Czech Republic', 'Prague', 'Prague', 2017, 4, 'Apartment', 1, 4, 3, 2, 60, 55, 'B1152', 'P1152', 'Prague'],
  ['LST1153', 62600, '188/e572e268f2da2b07aebfba8610d7a.webp', 'https://realting.com/uzbekistan/property/1768138', 'Uzbekistan', 'Tashkent', 'Tashkent', 2011, 7, 'Apartment', 1, 2, 1, 1, 35, 32, 'B1153', 'P1153', 'Tashkent']
];

const exportedListings = ROWS.map((row) => {
  const [
    id,
    price,
    imagePath,
    listingUrl,
    country,
    region,
    city,
    built,
    floors,
    type,
    floor,
    rooms,
    bedrooms,
    bathrooms,
    area,
    living,
    buildingId,
    propertyId,
    place
  ] = row;

  return {
    id,
    propertyId,
    buildingId,
    name: `${type} in ${place}`,
    type,
    country,
    region,
    city,
    place,
    price,
    built,
    floors,
    floor,
    rooms,
    bedrooms,
    bathrooms,
    area,
    living,
    image: IMG + imagePath,
    url: listingUrl
  };
});

export const demoListings = exportedListings;

export const countries = [...new Set(demoListings.map((l) => l.country))].sort();

export const budgetFloor = 0;
export const budgetCeiling = 1200000;

/** A plain-language summary built only from the columns we actually have. */
export function describe(listing) {
  const where = listing.city ? `${listing.city}, ${listing.country}` : listing.country;
  const rooms = listing.rooms ?? listing.bedrooms;
  const label = `${rooms ? `${rooms}-room ` : ''}${listing.type.toLowerCase()}`;
  const sentences = [`A ${label} in ${where}.`];

  const space = listing.living ?? listing.area;
  if (space) {
    const total =
      listing.area && listing.living && listing.area !== listing.living
        ? ` of ${listing.area} m² total`
        : '';
    sentences.push(`${space} m² of living space${total}.`);
  }

  const layout = [];
  if (listing.bedrooms != null) {
    layout.push(`${listing.bedrooms} bedroom${listing.bedrooms === 1 ? '' : 's'}`);
  }
  if (listing.bathrooms != null) {
    layout.push(`${listing.bathrooms} bathroom${listing.bathrooms === 1 ? '' : 's'}`);
  }
  if (layout.length) sentences.push(`It has ${layout.join(' and ')}.`);

  const place = [];
  if (listing.floor != null) place.push(`on floor ${listing.floor}`);
  if (listing.floors != null) place.push(`of a ${listing.floors}-storey building`);
  if (listing.built != null) place.push(`built in ${listing.built}`);
  if (place.length) sentences.push(`Set ${place.join(' ')}.`);

  return sentences.join(' ');
}

export function formatPrice(value) {
  return `$${Number(value).toLocaleString('en-US')}`;
}

/** The listing title the catalogue stores, built from the same fields. */
export function listingTitle(home) {
  const area = home.living ?? home.area;
  return (
    `${home.rooms ? `${home.rooms} room ` : ''}${home.type.toLowerCase()}` +
    `${area ? ` ${area} m²` : ''} in ${home.place} | ${home.country}`
  );
}

/**
 * Client-side anomaly check for "add home". Returns the reasons the insert
 * must be blocked; an empty list means the draft is safe to send.
 */
export function validateListing(draft) {
  const problems = [];
  const number = (value) => (value === '' || value == null ? NaN : Number(value));
  const thisYear = new Date().getFullYear();

  if (!propertyTypes.includes(draft.type)) problems.push('Pick a home type from the list.');
  if (!draft.photo) {
    problems.push('A photo of the home is required.');
  } else {
    if (!PHOTO_TYPES.includes(draft.photo.type)) {
      problems.push('Use a JPG, PNG or WebP photo.');
    }
    if (draft.photo.size > PHOTO_LIMIT) {
      const megabytes = (draft.photo.size / 1024 / 1024).toFixed(1);
      problems.push(`The photo must be 2 MB or smaller (yours is ${megabytes} MB).`);
    }
  }
  if (!String(draft.country ?? '').trim()) problems.push('A country is required.');
  if (!(number(draft.price) > 0)) problems.push('The price must be a number greater than 0.');
  if (!(number(draft.area) > 0)) problems.push('The total area must be greater than 0 m².');
  if (!(number(draft.floors) >= 1)) problems.push('Total floors must be at least 1.');
  if (number(draft.floor) < 1) problems.push('The floor must be at least 1.');
  if (number(draft.floor) > number(draft.floors)) {
    problems.push('The floor cannot be above the building’s total floors.');
  }
  if (!(number(draft.bedrooms) >= 1)) problems.push('A home needs at least 1 bedroom.');
  if (!(number(draft.bathrooms) >= 1)) problems.push('A home needs at least 1 bathroom.');
  if (!(number(draft.rooms) >= number(draft.bedrooms))) {
    problems.push('Rooms cannot be fewer than bedrooms.');
  }
  if (number(draft.living) > number(draft.area)) {
    problems.push('Living area cannot be larger than the total area.');
  }
  if (draft.built !== '' && draft.built != null) {
    const built = number(draft.built);
    if (!(built >= 1800 && built <= thisYear + 10)) {
      problems.push(`The build year must be between 1800 and ${thisYear + 10}.`);
    }
  }

  return problems;
}
