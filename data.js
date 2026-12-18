// Data transcribed from "International Travel Guide from Bengaluru (BLR)".
// Fares are indicative return fares from BLR in INR. Months: 1 = Jan ... 12 = Dec.
// visa: "free" (visa-free / VOA / free ETA), "evisa" (online e-visa / eTA), "sticker" (embassy / VFS visa)

// Month range helper, wraps around the year end: R(11, 4) => Nov..Apr
function R(a, b) {
  const out = [];
  let m = a;
  while (true) {
    out.push(m);
    if (m === b) break;
    m = m === 12 ? 1 : m + 1;
  }
  return out;
}
const U = (...lists) => [...new Set(lists.flat())].sort((x, y) => x - y);

const DESTINATIONS = [
  // 1. South Asia & Near Islands
  { name: "Sri Lanka", flag: "🇱🇰", region: "South Asia & Near Islands", min: 22000, max: 26000, time: "~1 hr 30 min", stops: "Nonstop", entry: "Free 30-day ETA (apply online pre-flight)", visa: "free", seasonText: "Dec – Apr (South/West coast)", best: R(12, 4), places: ["Sigiriya Rock Fortress", "Ella (Nine Arch Bridge)", "Galle Fort", "Mirissa"] },
  { name: "Maldives (Malé)", flag: "🇲🇻", region: "South Asia & Near Islands", min: 27500, max: 34500, time: "~2 hr 15 min", stops: "Nonstop (IndiGo)", entry: "Free VOA / visa-free (fill IMUGA online)", visa: "free", seasonText: "Nov – Apr", best: R(11, 4), places: ["Maafushi", "North & South Malé Atolls", "Vaadhoo Island", "Baa Atoll"] },
  { name: "Nepal", flag: "🇳🇵", region: "South Asia & Near Islands", min: 13500, max: 25500, time: "~3 hr nonstop (Nepal Airlines) / 4 hr 30 min+ (1-stop)", stops: "Nonstop / 1-stop", entry: "Free (Passport or original Voter ID)", visa: "free", seasonText: "Oct – Nov & Mar – Apr", best: U(R(10, 11), R(3, 4)), places: ["Kathmandu (Boudhanath Stupa)", "Pokhara", "Nagarkot", "Chitwan National Park"] },
  { name: "Bhutan (Paro)", flag: "🇧🇹", region: "South Asia & Near Islands", min: 28000, max: 42000, time: "~5–8 hr (1-stop via DEL/CCU/GAU)", stops: "1-stop", entry: "Visa-free (Entry Permit + ₹1,200/night SDF)", visa: "free", seasonText: "Mar – May & Sep – Nov", best: U(R(3, 5), R(9, 11)), places: ["Tiger's Nest Monastery (Paro)", "Thimphu", "Punakha Dzong", "Dochula Pass"], note: "Or fly to Bagdogra and drive." },

  // 2. Southeast & East Asia
  { name: "Thailand", flag: "🇹🇭", region: "Southeast & East Asia", min: 23000, max: 28000, time: "~2 hr 50 min – 4 hr 30 min", stops: "Nonstop to BKK/HKT/KBV", entry: "Free (visa-free + online TDAC)", visa: "free", seasonText: "Nov – Apr", best: R(11, 4), places: ["Bangkok Grand Palace", "Phi Phi & Krabi", "Phuket", "Chiang Mai"] },
  { name: "Malaysia", flag: "🇲🇾", region: "Southeast & East Asia", min: 17500, max: 22500, time: "~4 hr 15 min", stops: "Nonstop to KUL/LGK", entry: "Visa-free + MDAC (ends Dec 31, 2026; MyVISA e-Visa from Jan 2027)", visa: "free", seasonText: "Dec – Apr (West Coast)", best: R(12, 4), places: ["Petronas Twin Towers (KL)", "Batu Caves", "Langkawi", "Penang", "Genting Highlands"], note: "Visa-free period for Indians ends 31 Dec 2026. From 1 Jan 2027 you need to apply for a MyVISA online before departure." },
  { name: "Singapore", flag: "🇸🇬", region: "Southeast & East Asia", min: 15000, max: 26000, time: "~4 hr 35 min", stops: "Nonstop", entry: "Tourist Visa (~₹2,500–₹3,500)", visa: "evisa", seasonText: "Feb – Apr / Year-round", best: R(1, 12), places: ["Marina Bay Sands", "Gardens by the Bay", "Sentosa Island", "Jewel Changi"] },
  { name: "Vietnam", flag: "🇻🇳", region: "Southeast & East Asia", min: 20000, max: 25000, time: "~4 hr 45 min", stops: "Nonstop to HAN/SGN", entry: "e-Visa (~₹2,100)", visa: "evisa", seasonText: "Oct – Apr", best: R(10, 4), places: ["Ha Long Bay", "Hanoi Old Quarter", "Da Nang (Golden Bridge)", "Hoi An", "Phu Quoc"] },
  { name: "Bali (Indonesia)", flag: "🇮🇩", region: "Southeast & East Asia", min: 32600, max: 38800, time: "~6 hr 45 min nonstop (IndiGo) / 9–11 hr (1-stop)", stops: "Nonstop / 1-stop", entry: "e-VOA + Bali Tourist Levy (~₹3,500)", visa: "evisa", seasonText: "Apr – Oct", best: R(4, 10), places: ["Ubud (Tegallalang Rice Terraces)", "Uluwatu & Tanah Lot Temples", "Nusa Penida", "Seminyak"] },
  { name: "Cambodia (Siem Reap)", flag: "🇰🇭", region: "Southeast & East Asia", min: 24000, max: 34000, time: "~7–10 hr (1-stop via BKK/KUL/SIN)", stops: "1-stop", entry: "e-Visa or VOA (~$30 / ₹2,700 + free e-Arrival card)", visa: "evisa", seasonText: "Nov – Mar", best: R(11, 3), places: ["Angkor Wat", "Bayon Temple", "Phnom Penh", "Koh Rong Islands"] },
  { name: "Hong Kong & Macau", flag: "🇭🇰", region: "Southeast & East Asia", min: 28000, max: 42000, time: "~5 hr 45 min", stops: "Nonstop (Cathay Pacific)", entry: "Hong Kong: free online PAR (14 days); Macau: visa-free (30 days)", visa: "free", seasonText: "Oct – Dec", best: R(10, 12), places: ["Victoria Peak", "Hong Kong Disneyland", "Lantau Island", "Ruins of St. Paul's (Macau)"] },
  { name: "Philippines (Manila / Cebu)", flag: "🇵🇭", region: "Southeast & East Asia", min: 28000, max: 40000, time: "~8–11 hr (1-stop via SIN/KUL/HKG)", stops: "1-stop", entry: "Visa-free (14 days) or e-Visa + free eTravel card", visa: "free", seasonText: "Dec – May", best: R(12, 5), places: ["El Nido & Coron (Palawan)", "Boracay", "Cebu", "Chocolate Hills (Bohol)"] },
  { name: "Japan (Tokyo)", flag: "🇯🇵", region: "Southeast & East Asia", min: 53000, max: 72000, time: "~7 hr 35 min nonstop (JAL, ₹97,000+) / 10–14 hr (1-stop)", stops: "1-stop (nonstop ₹97,000+)", entry: "Sticker / e-Visa (₹500 visa fee + VFS service charge)", visa: "sticker", seasonText: "Mar – May (cherry blossoms) & Oct – Nov (autumn)", best: U(R(3, 5), R(10, 11)), places: ["Tokyo (Shibuya, Sensoji)", "Mount Fuji & Hakone", "Kyoto", "Osaka"], note: "Fare shown is for 1-stop itineraries; the JAL nonstop is ₹97,000+." },
  { name: "South Korea (Seoul)", flag: "🇰🇷", region: "Southeast & East Asia", min: 43000, max: 58000, time: "~10 hr 30 min – 16 hr (1-stop via BKK/SIN/HKG)", stops: "1-stop", entry: "Sticker Visa (₹3,600 single-entry + BLS service charge)", visa: "sticker", seasonText: "Mar – May & Sep – Nov", best: U(R(3, 5), R(9, 11)), places: ["Gyeongbokgung Palace", "Bukchon Hanok Village", "N Seoul Tower", "Busan", "Jeju Island"] },

  // 3. Middle East & North Africa
  { name: "Oman (Muscat)", flag: "🇴🇲", region: "Middle East & North Africa", min: 18000, max: 28000, time: "~3 hr 40 min", stops: "Nonstop (Oman Air / SalamAir)", entry: "e-Visa (~₹4,500) or simplified entry with valid US/UK/Schengen visa", visa: "evisa", seasonText: "Oct – Mar", best: R(10, 3), places: ["Sultan Qaboos Grand Mosque", "Wahiba Sands", "Wadi Shab", "Jebel Akhdar", "Nizwa Fort"] },
  { name: "Qatar (Doha)", flag: "🇶🇦", region: "Middle East & North Africa", min: 22000, max: 32000, time: "~4 hr 15 min", stops: "Nonstop (Qatar Airways / IndiGo)", entry: "Free VOA / visa-free (30 days; confirmed Discover Qatar hotel often required)", visa: "free", seasonText: "Nov – Mar", best: R(11, 3), places: ["Souq Waqif", "Museum of Islamic Art", "The Pearl-Qatar", "Inland Sea Desert Safari"] },
  { name: "Dubai / Abu Dhabi (UAE)", flag: "🇦🇪", region: "Middle East & North Africa", min: 23000, max: 32000, time: "~4 hr 15 min", stops: "Nonstop", entry: "e-Visa (~₹7,000) or VOA with valid US/UK/EU visa", visa: "evisa", seasonText: "Nov – Mar", best: R(11, 3), places: ["Burj Khalifa", "Dubai Marina", "Desert Safari", "Sheikh Zayed Grand Mosque (Abu Dhabi)", "Yas Island"] },
  { name: "Saudi Arabia (Riyadh / Jeddah)", flag: "🇸🇦", region: "Middle East & North Africa", min: 25000, max: 38000, time: "~5 hr – 5 hr 30 min", stops: "Nonstop (Saudia / IndiGo / Air India Express)", entry: "Sticker Visa via Tasheer, or e-Visa/VOA with valid US/UK/Schengen visa", visa: "sticker", seasonText: "Nov – Mar", best: R(11, 3), places: ["AlUla (Hegra)", "Edge of the World (Riyadh)", "Al-Balad (Jeddah)", "Red Sea Coast"] },
  { name: "Jordan (Amman)", flag: "🇯🇴", region: "Middle East & North Africa", min: 40000, max: 55000, time: "~8–11 hr (1-stop via DXB/AUH/DOH/KWI)", stops: "1-stop", entry: "VOA (~JOD 40 / ₹5,200; waived if buying Jordan Pass for 3+ nights)", visa: "free", seasonText: "Mar – May & Sep – Nov", best: U(R(3, 5), R(9, 11)), places: ["Petra", "Wadi Rum Desert", "Dead Sea", "Jerash Ruins", "Aqaba"] },
  { name: "Egypt (Cairo)", flag: "🇪🇬", region: "Middle East & North Africa", min: 45000, max: 65000, time: "~9 hr 20 min – 13 hr 30 min (1-stop via KWI/DXB/AUH)", stops: "1-stop", entry: "e-Visa (~₹2,100 / $25) or VOA with valid US/UK/Schengen visa", visa: "evisa", seasonText: "Oct – Apr", best: R(10, 4), places: ["Great Pyramids of Giza & Sphinx", "Grand Egyptian Museum", "Luxor", "Nile Cruise"] },

  // 4. Caucasus, Central Asia & Eurasia
  { name: "Georgia (Tbilisi)", flag: "🇬🇪", region: "Caucasus, Central Asia & Eurasia", min: 47500, max: 57000, time: "~8–12 hr (1-stop via SHJ/KWI/AUH/DOH)", stops: "1-stop", entry: "e-Visa (~₹1,700 / $20) or visa-free with valid US/UK/Schengen visa", visa: "evisa", seasonText: "May – Jun & Sep – Oct", best: U(R(5, 6), R(9, 10)), places: ["Old Tbilisi", "Kazbegi (Gergeti Trinity Church)", "Kakheti Wine Region", "Batumi"] },
  { name: "Kazakhstan (Almaty)", flag: "🇰🇿", region: "Caucasus, Central Asia & Eurasia", min: 51800, max: 56000, time: "~8–11 hr (1-stop via DEL/DXB); ~3 hr 30 min nonstop from DEL", stops: "1-stop", entry: "Free (14-day visa-free stay)", visa: "free", seasonText: "May – Sep & Dec – Feb", best: U(R(5, 9), R(12, 2)), places: ["Big Almaty Lake", "Shymbulak Ski Resort", "Charyn Canyon", "Kolsai Lakes"] },
  { name: "Uzbekistan (Tashkent)", flag: "🇺🇿", region: "Caucasus, Central Asia & Eurasia", min: 43800, max: 46000, time: "~9–12 hr (1-stop via DEL/SHJ); ~3 hr nonstop from DEL", stops: "1-stop", entry: "e-Visa (~₹1,700 / $20)", visa: "evisa", seasonText: "Apr – May & Sep – Oct", best: U(R(4, 5), R(9, 10)), places: ["Samarkand (Registan Square)", "Bukhara Old City", "Khiva", "Tashkent Chorsu Bazaar"] },
  { name: "Azerbaijan (Baku)", flag: "🇦🇿", region: "Caucasus, Central Asia & Eurasia", min: 48000, max: 63000, time: "~10 hr 50 min – 14 hr (1-stop via SHJ/KWI/DXB)", stops: "1-stop", entry: "ASAN e-Visa (~₹2,200 / $26)", visa: "evisa", seasonText: "Apr – Jun & Sep – Oct", best: U(R(4, 6), R(9, 10)), places: ["Baku Flame Towers", "Old City (Icherisheher)", "Heydar Aliyev Center", "Gobustan", "Shahdag"] },
  { name: "Turkey (Istanbul)", flag: "🇹🇷", region: "Caucasus, Central Asia & Eurasia", min: 33000, max: 50000, time: "~11–13 hr (1-stop via KWI/DXB/AUH)", stops: "1-stop", entry: "Sticker Visa (~₹5,000–₹6,000 + VFS fees) or e-Visa with valid US/UK/Schengen visa", visa: "sticker", seasonText: "Apr – May & Sep – Nov", best: U(R(4, 5), R(9, 11)), places: ["Hagia Sophia & Blue Mosque", "Cappadocia", "Pamukkale", "Antalya"] },
  { name: "Russia (Moscow)", flag: "🇷🇺", region: "Caucasus, Central Asia & Eurasia", min: 52000, max: 60000, time: "~11–14 hr (1-stop via AUH/SHJ/DOH)", stops: "1-stop", entry: "Unified e-Visa (~₹4,500 / $52)", visa: "evisa", seasonText: "May – Sep & Dec – Feb", best: U(R(5, 9), R(12, 2)), places: ["Red Square & St. Basil's Cathedral", "The Kremlin", "Hermitage Museum (St. Petersburg)"] },

  // 5. Europe & UK
  { name: "Germany (Frankfurt / Munich)", flag: "🇩🇪", region: "Europe & the UK", min: 42000, max: 62000, time: "~9 hr 45 min – 10 hr nonstop (Lufthansa) / 12–14 hr (1-stop)", stops: "Nonstop / 1-stop", entry: "Schengen Visa (€90 + VFS)", visa: "sticker", seasonText: "May – Sep & Dec (Christmas markets)", best: U(R(5, 9), [12]), places: ["Munich & Neuschwanstein Castle", "Berlin", "Black Forest", "Rhine Valley", "Heidelberg"] },
  { name: "Switzerland (Zurich)", flag: "🇨🇭", region: "Europe & the UK", min: 39800, max: 51000, time: "~10 hr 25 min nonstop (SWISS) / 13–16 hr (1-stop)", stops: "Nonstop / 1-stop", entry: "Schengen Visa (€90 + VFS)", visa: "sticker", seasonText: "Jun – Sep & Dec – Mar", best: U(R(6, 9), R(12, 3)), places: ["Zermatt (Matterhorn)", "Interlaken & Jungfraujoch", "Lucerne", "Lauterbrunnen"] },
  { name: "France (Paris)", flag: "🇫🇷", region: "Europe & the UK", min: 45000, max: 58000, time: "~10 hr 30 min nonstop (Air France) / 12–15 hr (1-stop)", stops: "Nonstop / 1-stop", entry: "Schengen Visa (€90 + VFS)", visa: "sticker", seasonText: "Apr – Jun & Sep – Oct", best: U(R(4, 6), R(9, 10)), places: ["Eiffel Tower", "Louvre Museum", "Montmartre", "Palace of Versailles", "French Riviera"] },
  { name: "Netherlands (Amsterdam)", flag: "🇳🇱", region: "Europe & the UK", min: 46000, max: 56000, time: "~10 hr 40 min nonstop (KLM) / 13–15 hr (1-stop)", stops: "Nonstop / 1-stop", entry: "Schengen Visa (€90 + VFS)", visa: "sticker", seasonText: "Apr – May (tulips) & Jun – Sep", best: R(4, 9), places: ["Amsterdam Canals", "Keukenhof Gardens", "Zaanse Schans Windmills", "Rijksmuseum"] },
  { name: "United Kingdom (London)", flag: "🇬🇧", region: "Europe & the UK", min: 51000, max: 62000, time: "~11 hr nonstop (Air India / BA / Virgin) / 13–16 hr (1-stop)", stops: "Nonstop / 1-stop", entry: "UK Standard Visitor Visa (~₹13,500–₹14,500)", visa: "sticker", seasonText: "May – Sep", best: R(5, 9), places: ["Big Ben & Westminster", "Tower Bridge", "Edinburgh & Scottish Highlands", "Cotswolds"] },
  { name: "Czechia (Prague) / Austria (Vienna)", flag: "🇨🇿", region: "Europe & the UK", min: 46000, max: 56000, time: "~11–14 hr (1-stop via IST/DOH/DXB)", stops: "1-stop", entry: "Schengen Visa (€90 + VFS)", visa: "sticker", seasonText: "Apr – Jun & Sep – Oct", best: U(R(4, 6), R(9, 10)), places: ["Prague (Charles Bridge, Old Town)", "Vienna (Schönbrunn Palace)", "Hallstatt", "Salzburg"] },
  { name: "Hungary (Budapest)", flag: "🇭🇺", region: "Europe & the UK", min: 45000, max: 58000, time: "~11–14 hr (1-stop via DXB/DOH/FRA)", stops: "1-stop", entry: "Schengen Visa (€90 + VFS)", visa: "sticker", seasonText: "Apr – Jun & Sep – Oct", best: U(R(4, 6), R(9, 10)), places: ["Hungarian Parliament", "Buda Castle", "Széchenyi Thermal Baths", "Danube River Cruise"] },
  { name: "Italy (Rome / Milan)", flag: "🇮🇹", region: "Europe & the UK", min: 46800, max: 55000, time: "~11–14 hr (1-stop via DEL/DXB/AUH)", stops: "1-stop", entry: "Schengen Visa (€90 + VFS)", visa: "sticker", seasonText: "Apr – Jun & Sep – Oct", best: U(R(4, 6), R(9, 10)), places: ["Rome (Colosseum, Vatican)", "Venice Canals", "Florence & Tuscany", "Amalfi Coast"] },
  { name: "Greece (Athens)", flag: "🇬🇷", region: "Europe & the UK", min: 45000, max: 60000, time: "~11–15 hr (1-stop via AUH/DOH/DEL)", stops: "1-stop", entry: "Schengen Visa (€90 + VFS)", visa: "sticker", seasonText: "May – Jun & Sep – Oct", best: U(R(5, 6), R(9, 10)), places: ["Acropolis (Athens)", "Santorini", "Mykonos", "Crete", "Meteora"] },
  { name: "Spain (Madrid / Barcelona)", flag: "🇪🇸", region: "Europe & the UK", min: 48000, max: 62000, time: "~12–15 hr (1-stop via DXB/DOH/AUH/FRA)", stops: "1-stop", entry: "Schengen Visa (€90 + VFS)", visa: "sticker", seasonText: "Apr – Jun & Sep – Oct", best: U(R(4, 6), R(9, 10)), places: ["Sagrada Família (Barcelona)", "Madrid", "Alhambra (Granada)", "Seville", "Ibiza"] },
  { name: "Portugal (Lisbon / Porto)", flag: "🇵🇹", region: "Europe & the UK", min: 50000, max: 65000, time: "~13–16 hr (1-stop via DXB/DOH/FRA/LHR)", stops: "1-stop", entry: "Schengen Visa (€90 + VFS)", visa: "sticker", seasonText: "Apr – Jun & Sep – Oct", best: U(R(4, 6), R(9, 10)), places: ["Lisbon (Alfama, Belém)", "Sintra Palaces", "Porto (Douro Valley)", "Algarve Coast"] },
  { name: "Croatia (Zagreb / Dubrovnik)", flag: "🇭🇷", region: "Europe & the UK", min: 50000, max: 65000, time: "~12–15 hr (1-stop via DOH/DXB/FRA/MUC)", stops: "1-stop", entry: "Schengen Visa (€90 + VFS)", visa: "sticker", seasonText: "May – Jun & Sep – Oct", best: U(R(5, 6), R(9, 10)), places: ["Dubrovnik Old Town", "Split", "Plitvice Lakes National Park", "Hvar Island"] },
  { name: "Finland (Helsinki / Lapland)", flag: "🇫🇮", region: "Europe & the UK", min: 48000, max: 68000, time: "~13 hr (1-stop via DXB or DOH)", stops: "1-stop", entry: "Schengen Visa (€90 + VFS)", visa: "sticker", seasonText: "Jun – Aug (Midnight Sun) & Dec – Mar (Northern Lights / Snow)", best: U(R(6, 8), R(12, 3)), places: ["Rovaniemi (Santa Claus Village & Glass Igloos)", "Helsinki", "Suomenlinna", "Lapland"] },
  { name: "Norway (Oslo / Tromsø)", flag: "🇳🇴", region: "Europe & the UK", min: 52000, max: 70000, time: "~13–16 hr (1-stop via DOH/DXB/AMS/FRA)", stops: "1-stop", entry: "Schengen Visa (€90 + VFS)", visa: "sticker", seasonText: "Jun – Aug (Fjords) & Nov – Mar (Northern Lights)", best: U(R(6, 8), R(11, 3)), places: ["Tromsø", "Geirangerfjord & Flåm Railway", "Bergen", "Lofoten Islands", "Oslo"] },
  { name: "Iceland (Reykjavík)", flag: "🇮🇸", region: "Europe & the UK", min: 65000, max: 90000, time: "~15–19 hr (1-stop via LHR/AMS/FRA/CDG)", stops: "1-stop", entry: "Schengen Visa (€90 + VFS)", visa: "sticker", seasonText: "Jun – Aug (Ring Road) & Sep – Mar (Northern Lights)", best: R(6, 3), places: ["Golden Circle", "Blue Lagoon", "Vik Black Sand Beach", "Jökulsárlón Glacier Lagoon"] },

  // 6. Indian Ocean, Africa, Oceania & the Americas
  { name: "Mauritius", flag: "🇲🇺", region: "Indian Ocean, Africa, Oceania & Americas", min: 38000, max: 52000, time: "~6 hr 30 min", stops: "Nonstop (IndiGo)", entry: "Free (visa-free / VOA up to 60–90 days)", visa: "free", seasonText: "May – Dec", best: R(5, 12), places: ["Grand Baie", "Île aux Cerfs", "Chamarel Seven Coloured Earth", "Le Morne"] },
  { name: "Seychelles (Mahé)", flag: "🇸🇨", region: "Indian Ocean, Africa, Oceania & Americas", min: 42000, max: 58000, time: "~8–11 hr (1-stop via AUH/DXB/DOH/BOM)", stops: "1-stop", entry: "Visa-free + mandatory online Travel Authorisation (€10 / ~₹950)", visa: "free", seasonText: "Apr – May & Oct – Nov", best: U(R(4, 5), R(10, 11)), places: ["Mahé", "Praslin (Anse Lazio)", "La Digue (Anse Source d'Argent)"] },
  { name: "Kenya (Nairobi)", flag: "🇰🇪", region: "Indian Ocean, Africa, Oceania & Americas", min: 42000, max: 58000, time: "~8–11 hr (1-stop via ADD/DXB/DOH/BOM)", stops: "1-stop", entry: "Electronic Travel Authorisation / eTA (~$30 / ₹2,700)", visa: "evisa", seasonText: "Jul – Oct (Great Migration) & Jan – Feb", best: U(R(7, 10), R(1, 2)), places: ["Masai Mara National Reserve", "Amboseli (Mt. Kilimanjaro views)", "Lake Nakuru"] },
  { name: "South Africa (Cape Town / Johannesburg)", flag: "🇿🇦", region: "Indian Ocean, Africa, Oceania & Americas", min: 55000, max: 75000, time: "~13–17 hr (1-stop via DXB/DOH/ADD/AUH)", stops: "1-stop", entry: "e-Visa or Sticker Visa (~₹2,500 + VFS fees)", visa: "sticker", seasonText: "Oct – Apr (Cape Town) & May – Sep (Safari)", best: R(1, 12), places: ["Cape Town (Table Mountain, Cape of Good Hope)", "Kruger National Park", "Garden Route"] },
  { name: "Australia (Sydney / Melbourne)", flag: "🇦🇺", region: "Indian Ocean, Africa, Oceania & Americas", min: 55000, max: 85000, time: "~11 hr 30 min nonstop BLR–SYD (Qantas) / 13–16 hr (1-stop)", stops: "Nonstop / 1-stop", entry: "Subclass 600 Online Visitor Visa (AUD 250 / ~₹15,300 + VFS biometrics)", visa: "sticker", seasonText: "Sep – Nov & Mar – May", best: U(R(9, 11), R(3, 5)), places: ["Sydney Opera House", "Great Ocean Road (Melbourne)", "Great Barrier Reef", "Gold Coast"] },
  { name: "New Zealand (Auckland / Queenstown)", flag: "🇳🇿", region: "Indian Ocean, Africa, Oceania & Americas", min: 75000, max: 105000, time: "~16–20 hr (1-stop via SIN/KUL/SYD)", stops: "1-stop", entry: "Online Visitor Visa + IVL (NZD 441 / ~₹22,500 + VFS)", visa: "sticker", seasonText: "Nov – Apr", best: R(11, 4), places: ["Queenstown", "Milford Sound", "Rotorua", "Hobbiton", "Lake Tekapo", "Mount Cook"] },
  { name: "United States (New York / San Francisco)", flag: "🇺🇸", region: "Indian Ocean, Africa, Oceania & Americas", min: 75000, max: 115000, time: "~16–22 hr (1-stop via DXB/DOH/LHR/FRA/DEL)", stops: "1-stop", entry: "B1/B2 Visitor Visa ($185 / ~₹17,000; book interview months ahead)", visa: "sticker", seasonText: "Apr – Jun & Sep – Oct", best: U(R(4, 6), R(9, 10)), places: ["New York City", "Grand Canyon & Las Vegas", "San Francisco & Yosemite", "Orlando"] },
  { name: "Canada (Toronto / Vancouver)", flag: "🇨🇦", region: "Indian Ocean, Africa, Oceania & Americas", min: 80000, max: 120000, time: "~18–23 hr (1-stop via LHR/FRA/AMS/DXB/DOH)", stops: "1-stop", entry: "Online Visitor Visa + Biometrics (CAD 185 / ~₹12,000)", visa: "sticker", seasonText: "Jun – Oct", best: R(6, 10), places: ["Banff & Jasper National Parks", "Niagara Falls", "Toronto", "Vancouver", "Quebec City"] },
];

const BUDGETS = [
  { id: "20-30", label: "₹20,000 – ₹30,000", short: "₹20k – 30k", lo: 20000, hi: 30000 },
  { id: "30-40", label: "₹30,000 – ₹40,000", short: "₹30k – 40k", lo: 30000, hi: 40000 },
  { id: "40-50", label: "₹40,000 – ₹50,000", short: "₹40k – 50k", lo: 40000, hi: 50000 },
  { id: "50+", label: "₹50,000 and above", short: "₹50k and above", lo: 50000, hi: Infinity },
];

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const MONTHS_FULL = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];

const PRE_TRAVEL_NOTES = [
  "Passport validity: at least 6 months remaining from your return date (Nepal is the only exception, accepting an original Voter ID).",
  "Apply for Schengen, UK, Australia and New Zealand visas at least 6–8 weeks before departure. For the US B1/B2 visa, check interview wait times several months ahead.",
  "Even visa-free countries need online declarations 24–72 hours before flying: TDAC (Thailand), IMUGA (Maldives), MDAC (Malaysia), eTravel (Philippines), PAR (Hong Kong), Travel Authorisation (Seychelles).",
  "A valid US, UK or Schengen visa unlocks cheaper or faster entry elsewhere: visa-free Georgia, e-Visa for Turkey and Oman, VOA for UAE, Saudi Arabia and Egypt.",
];

// Traveller-friendly regions used for the region filter and for grouping results.
const REGIONS = [
  "South Asia & Islands",
  "Southeast & East Asia",
  "Middle East & North Africa",
  "Central Asia & Caucasus",
  "Europe & UK",
  "Africa & Indian Ocean",
  "Oceania",
  "Americas",
];
const REGION_OF = {
  "South Asia & Islands": ["Sri Lanka", "Maldives (Malé)", "Nepal", "Bhutan (Paro)"],
  "Southeast & East Asia": ["Thailand", "Malaysia", "Singapore", "Vietnam", "Bali (Indonesia)", "Cambodia (Siem Reap)", "Hong Kong & Macau", "Philippines (Manila / Cebu)", "Japan (Tokyo)", "South Korea (Seoul)"],
  "Middle East & North Africa": ["Oman (Muscat)", "Qatar (Doha)", "Dubai / Abu Dhabi (UAE)", "Saudi Arabia (Riyadh / Jeddah)", "Jordan (Amman)", "Egypt (Cairo)"],
  "Central Asia & Caucasus": ["Georgia (Tbilisi)", "Kazakhstan (Almaty)", "Uzbekistan (Tashkent)", "Azerbaijan (Baku)", "Turkey (Istanbul)", "Russia (Moscow)"],
  "Africa & Indian Ocean": ["Mauritius", "Seychelles (Mahé)", "Kenya (Nairobi)", "South Africa (Cape Town / Johannesburg)"],
  "Oceania": ["Australia (Sydney / Melbourne)", "New Zealand (Auckland / Queenstown)"],
  "Americas": ["United States (New York / San Francisco)", "Canada (Toronto / Vancouver)"],
};
DESTINATIONS.forEach((d) => {
  const r = Object.keys(REGION_OF).find((k) => REGION_OF[k].includes(d.name));
  d.region = r || "Europe & UK"; // every European entry is listed under "Europe & UK" already
});
