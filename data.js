// Tatorte, Figuren und Zeichnungen
const WHO = [["Anton","m"],["Bella","f"],["Cem","m"],["Doro","f"],["Emil","m"],["Fatma","f"],["Gustav","m"],["Hanna","f"]];
const OBJ = {
 reifen:["einem Reifenstapel",`<ellipse cx="50" cy="70" rx="30" ry="15" fill="#1d1f24"/><path d="M20 38v32h60V38z" fill="#1d1f24"/><path d="M20 53q30 18 60 0" stroke="#565b66" stroke-width="4" fill="none"/><ellipse cx="50" cy="38" rx="30" ry="15" fill="#363a43"/><ellipse cx="50" cy="38" rx="14" ry="7" fill="#14151a"/>`],
 wagen:["einem Werkzeugwagen",`<rect x="22" y="26" width="56" height="50" rx="5" fill="#c9302c"/><rect x="22" y="26" width="56" height="9" rx="4" fill="#e8605a"/><path d="M29 43h42M29 54h42M29 65h42" stroke="#7f1512" stroke-width="4" stroke-linecap="round"/><circle cx="31" cy="81" r="6" fill="#2a2c33"/><circle cx="69" cy="81" r="6" fill="#2a2c33"/>`],
 schirm:["einem Bildschirm",`<rect x="16" y="24" width="68" height="44" rx="5" fill="#23262e"/><rect x="21" y="29" width="58" height="34" rx="2" fill="#4aa3e0"/><path d="M26 56l12-12 9 7 16-16 11 9" stroke="#fff" stroke-width="4" fill="none" stroke-linejoin="round"/><path d="M43 68h14v9h12v6H31v-6h12z" fill="#565b66"/>`],
 pflanze:["einer Pflanze",`<path d="M50 62C22 60 18 38 20 26c18 2 30 14 30 36z" fill="#2f8f4e"/><path d="M50 62c28-2 32-24 30-36-18 2-30 14-30 36z" fill="#46ad66"/><path d="M50 64C38 46 42 24 50 14c8 10 12 32 0 50z" fill="#5cc47c"/><path d="M33 62h34l-5 24H38z" fill="#b8683a"/><path d="M31 60h38v8H31z" fill="#d4834f"/>`],
 sessel:["einem Sessel",`<rect x="26" y="20" width="48" height="46" rx="12" fill="#8a4fa3"/><rect x="16" y="42" width="16" height="34" rx="8" fill="#6d3a84"/><rect x="68" y="42" width="16" height="34" rx="8" fill="#6d3a84"/><rect x="30" y="50" width="40" height="22" rx="6" fill="#a96cc2"/><path d="M26 76v8M74 76v8" stroke="#3b2147" stroke-width="6"/>`],
 kiste:["einer Kiste",`<rect x="19" y="26" width="62" height="54" rx="3" fill="#b27a3e"/><path d="M19 43h62M19 62h62" stroke="#7d4f20" stroke-width="3"/><path d="M27 26v54M73 26v54" stroke="#d39c5e" stroke-width="8"/>`],
 lampe:["einer Lampe",`<path d="M50 44v36" stroke="#5b5f6a" stroke-width="5"/><ellipse cx="50" cy="82" rx="18" ry="5" fill="#5b5f6a"/><path d="M36 16h28l14 32H22z" fill="#ffc83d"/><path d="M36 16h11L38 48H22z" fill="#ffe08a"/>`],
 fass:["einem Fass",`<path d="M28 22h44q12 28 0 60H28q-12-32 0-60z" fill="#a8652f"/><path d="M42 22q-6 30 0 60M58 22q6 30 0 60" stroke="#7a431a" stroke-width="3" fill="none"/><path d="M24 36h52M24 68h52" stroke="#4b4f59" stroke-width="6"/>`],
 regal:["einem Regal",`<rect x="18" y="16" width="64" height="68" rx="3" fill="#7a4f2c"/><path d="M24 22h52v24H24zM24 53h52v25H24z" fill="#4a2d15"/><path d="M28 26h7v20h-7zM58 58h8v20h-8z" fill="#e05a47"/><path d="M37 29h7v17h-7zM30 60h8v18h-8z" fill="#4aa3e0"/><path d="M47 24h8v22h-8zM41 56h7v22h-7z" fill="#ffc83d"/><path d="M59 30h9v16h-9z" fill="#5cc47c"/>`]
};
const LOOT = {
 auto:`<path d="M8 64c0-10 8-14 20-15l12-13c3-3 6-4 10-4h14c5 0 8 2 11 6l7 11c8 1 11 5 11 12v5H8z" fill="#e0342b"/><path d="M39 48l8-9h8v9zM60 39h6c3 0 5 1 7 4l3 5H60z" fill="#cfe9fb"/><path d="M8 58h85v5H8z" fill="#fff" opacity=".85"/><g fill="#1d1f24"><circle cx="27" cy="67" r="11"/><circle cx="74" cy="67" r="11"/></g><g fill="#c9ced8"><circle cx="27" cy="67" r="5"/><circle cx="74" cy="67" r="5"/></g>`,
 tresor:`<rect x="16" y="16" width="68" height="64" rx="7" fill="#5d6675"/><rect x="24" y="24" width="52" height="48" rx="4" fill="#8f99a8"/><circle cx="50" cy="48" r="15" fill="#3d4450"/><path d="M50 36v24M38 48h24" stroke="#ffc83d" stroke-width="4" stroke-linecap="round"/><path d="M24 80h12v7H24zM64 80h12v7H64z" fill="#3d4450"/>`,
 glocke:`<path d="M44 14h12v10H44z" fill="#8c5a12"/><path d="M50 20c18 0 22 14 23 30 1 10 4 14 9 19v5H18v-5c5-5 8-9 9-19 1-16 5-30 23-30z" fill="#e8a820"/><path d="M50 20c-18 0-22 14-23 30-1 10-4 14-9 19v5h16c6-20-2-40 16-54z" fill="#ffd566"/><circle cx="50" cy="80" r="7" fill="#8c5a12"/>`,
 vase:`<path d="M40 14h20v8l-4 8c18 6 22 18 20 30-2 14-10 22-14 26H38c-4-4-12-12-14-26-2-12 2-24 20-30l-4-8z" fill="#2c6fbf"/><path d="M44 30c-18 6-22 18-20 30 2 14 10 22 14 26h6C34 66 34 44 47 30z" fill="#6aa6e8"/><path d="M25 52q12 10 25 0t25 0M26 64q12 10 24 0t24 0" stroke="#fff" stroke-width="4" fill="none"/>`,
 kamera:`<circle cx="34" cy="28" r="15" fill="#3a3f4b"/><circle cx="62" cy="26" r="17" fill="#3a3f4b"/><circle cx="34" cy="28" r="5" fill="#8f99a8"/><circle cx="62" cy="26" r="6" fill="#8f99a8"/><rect x="18" y="42" width="52" height="32" rx="6" fill="#23262e"/><path d="M70 52l18-9v30l-18-9z" fill="#565b66"/><circle cx="29" cy="53" r="4" fill="#ff4538"/><path d="M36 74l-8 14M52 74l8 14" stroke="#565b66" stroke-width="5" stroke-linecap="round"/>`,
 truhe:`<path d="M16 46c0-18 8-26 20-26h28c12 0 20 8 20 26z" fill="#a8652f"/><rect x="16" y="46" width="68" height="34" rx="3" fill="#8a4f20"/><path d="M16 46h68v7H16z" fill="#ffc83d"/><path d="M28 22v58M72 22v58" stroke="#ffc83d" stroke-width="6"/><rect x="42" y="42" width="16" height="19" rx="3" fill="#ffe08a"/><circle cx="50" cy="51" r="3.500" fill="#5b3410"/>`
};
// Räume: [Kurzname, Ortsangabe]
const PLACES = [
 {n:"Fahrerlager",bg:["#d7502f","#7c1f2b"],loot:"auto",at:"mit dem Opfer",o:["reifen","wagen","schirm","kiste"],
  r:[["Box","in der Box"],["Küche","in der Küche"],["Büro","im Büro"],["Lager","im Lager"],["Lounge","in der Lounge"],["Presse","im Presseraum"],["Garage","in der Garage"],["Zelt","im Zelt"]],
  who:["Mechaniker","Fahrerin","Reifenchef","Ingenieurin","Koch","Teamchefin","Reporter","Streckenpostin"],
  v:["Viktor Vollgas", "Teambesitzer"],
  s:["Kurz vor dem Start wird Viktor Vollgas leblos gefunden. In seiner Hand steckt ein Zündschlüssel.", "Viktor Vollgas wollte heute einen Fahrerwechsel verkünden. Dazu kam er nicht mehr.", "Beim Teamabend geht das Licht aus. Als es wieder angeht, ist Viktor Vollgas tot."],
  e:["Viktor hatte den Sabotageplan entdeckt.", "Der Vertrag fürs nächste Jahr war schon zerrissen.", "Viktor schuldete halb der Boxengasse Geld."]},
 {n:"Grandhotel",bg:["#a8782a","#4d2c14"],loot:"tresor",at:"mit dem Opfer",o:["sessel","pflanze","lampe","regal"],
  r:[["Lobby","in der Lobby"],["Küche","in der Küche"],["Bar","in der Bar"],["Sauna","in der Sauna"],["Suite","in der Suite"],["Büro","im Büro"],["Keller","im Keller"],["Garten","im Garten"]],
  who:["Page","Pianistin","Barkeeper","Direktorin","Koch","Stammgästin","Portier","Gärtnerin"],
  v:["Baronin von Rosen", "Dauergast"],
  s:["Die Baronin von Rosen ist tot, und ihr Schmuck im Tresor fehlt.", "Um Mitternacht fällt ein Schrei. Die Baronin von Rosen kommt nicht zum Frühstück.", "Die Baronin von Rosen wollte das Hotel verkaufen. Jemand war schneller."],
  e:["Der Schmuck steckte im Futter des Mantels.", "Die Baronin hatte die falsche Tür geöffnet.", "Ohne Verkauf blieb auch die Stelle sicher."]},
 {n:"Kreuzfahrt",bg:["#1b86b8","#0b2f5c"],loot:"glocke",at:"mit dem Opfer",o:["fass","kiste","sessel","lampe"],
  r:[["Brücke","auf der Brücke"],["Kabine","in der Kabine"],["Deck","auf dem Deck"],["Bar","in der Bar"],["Küche","in der Küche"],["Lager","im Lager"],["Pool","am Pool"],["Salon","im Salon"]],
  who:["Matrose","Sängerin","Steward","Kapitänin","Smutje","Reederin","Zauberer","Bademeisterin"],
  v:["Juwelier Perlmann", "Passagier"],
  s:["Mitten auf See läutet die Schiffsglocke. Juwelier Perlmann hört sie nicht mehr.", "Beim Kapitänsdinner bleibt ein Stuhl leer. Juwelier Perlmann ist tot.", "Kurz vor dem Hafen wird Juwelier Perlmann gefunden. Sein Koffer ist leer."],
  e:["Die Diamanten lagen im Klöppel der Glocke.", "Im Dinner war mehr als nur Salz.", "Im Hafen wartete schon ein Käufer."]},
 {n:"Museum",bg:["#3f7d6b","#173a3c"],loot:"vase",at:"mit dem Opfer",o:["regal","pflanze","schirm","lampe"],
  r:[["Halle","in der Halle"],["Archiv","im Archiv"],["Café","im Café"],["Shop","im Shop"],["Saal","im Saal"],["Labor","im Labor"],["Keller","im Keller"],["Garten","im Garten"]],
  who:["Wächter","Malerin","Restaurator","Direktorin","Kellner","Sammlerin","Professor","Studentin"],
  v:["Konrad Rahmen", "Kunsthändler"],
  s:["Konrad Rahmen wollte eine Fälschung enthüllen. Am Morgen ist er tot.", "Die Alarmanlage schweigt, doch Konrad Rahmen liegt im Museum. Er atmet nicht mehr.", "In der blauen Vase steckt ein Drohbrief an Konrad Rahmen. Zu spät."],
  e:["Die Fälschung stammte aus der eigenen Werkstatt.", "Nur eine Person kannte den Code der Anlage.", "Die Handschrift im Brief war eindeutig."]},
 {n:"Filmstudio",bg:["#7a4bc9","#2a1857"],loot:"kamera",at:"mit dem Opfer",o:["schirm","kiste","lampe","sessel"],
  r:[["Set","am Set"],["Maske","in der Maske"],["Regie","in der Regie"],["Fundus","im Fundus"],["Lager","im Lager"],["Büro","im Büro"],["Studio","im Studio"],["Bar","in der Bar"]],
  who:["Stuntman","Schauspielerin","Kameramann","Regisseurin","Caterer","Produzentin","Autor","Maskenbildnerin"],
  v:["Leo Glanz", "Filmstar"],
  s:["Die Sterbeszene war sehr überzeugend. Leider steht Leo Glanz nicht wieder auf.", "Leo Glanz verlangte ein neues Ende. Nun hat er sein eigenes bekommen.", "Die Kamera lief weiter, als es Leo Glanz traf. Nur der Film ist weg."],
  e:["Die Requisite war gegen eine echte getauscht.", "Das alte Ende sollte um jeden Preis bleiben.", "Der Film lag noch in der Jackentasche."]},
 {n:"Berghütte",bg:["#5c7fa8","#24344f"],loot:"truhe",at:"mit dem Opfer",o:["fass","kiste","regal","sessel"],
  r:[["Stube","in der Stube"],["Küche","in der Küche"],["Keller","im Keller"],["Stall","im Stall"],["Sauna","in der Sauna"],["Flur","im Flur"],["Kammer","in der Kammer"],["Dach","auf dem Dachboden"]],
  who:["Bergführer","Skilehrerin","Holzfäller","Hüttenwirtin","Koch","Forscherin","Jäger","Bergretterin"],
  v:["Sepp Gruber", "Schatzsucher"],
  s:["Die Hütte ist eingeschneit, und Sepp Gruber liegt tot neben seiner Schatzkarte.", "Sepp Gruber hatte die alte Truhe geöffnet. Den Inhalt sah er nur kurz.", "Ein Knarren in der Nacht. Am Morgen fehlt Sepp Gruber beim Kaiserschmarrn."],
  e:["Die Schatzkarte zeigte genau diese Hütte.", "In der Truhe lag das Gold des Großvaters.", "Im Schnee gab es nur eine einzige Spur."]}
];
const COL = ["#2f7de1","#e0455e","#1f9d7a","#8b52d6","#e07b1a","#0f8fa8","#7a6248","#c2408f"];
const LOOK = [["#f1c7a0","#5a3218"],["#e9b48c","#d9a13a"],["#c98f63","#1c1512"],["#f5d3b3","#a63d20"],["#f1c7a0","#9a9aa2"],["#a86f47","#23150f"],["#f0c4a4","#d8d8dc"],["#8a5a3a","#17100c"]];
function face(i) {
 const [s, h] = LOOK[i], c = COL[i];
 const back = {1:`<path d="M26 44c0-34 48-34 48 0v30H26z" fill="${h}"/>`,5:`<path d="M22 74V44c0-36 56-36 56 0v30z" fill="${h}"/>`,7:`<circle cx="50" cy="38" r="31" fill="${h}"/>`,3:`<circle cx="50" cy="12" r="10" fill="${h}"/>`}[i] || "";
 const top = {
  0:`<path d="M29 40c-2-28 44-28 42 0-8-8-34-8-42 0z" fill="${h}"/><path d="M28 34c0-26 44-26 44 0z" fill="${c}"/><path d="M58 30h25q3 5-3 6H56z" fill="${c}"/>`,
  1:`<path d="M28 44c0-30 44-30 44 0-6-12-14-14-24-14-8 0-16 4-20 14z" fill="${h}"/>`,
  2:`<path d="M29 40c-4-28 46-30 42 0-4-9-10-11-21-11s-18 2-21 11z" fill="${h}"/><path d="M32 54c2 18 34 18 36 0 0 24-36 24-36 0z" fill="${h}"/>`,
  3:`<path d="M29 42c-3-32 45-32 42 0-6-10-12-13-21-13s-16 3-21 13z" fill="${h}"/><g fill="none" stroke="#2a2c33" stroke-width="3"><circle cx="41" cy="47" r="7"/><circle cx="59" cy="47" r="7"/></g>`,
  4:`<path d="M31 30c-10-22 48-22 38 0z" fill="#fff"/><path d="M31 28h38v8H31z" fill="#dfe3ea"/><path d="M40 58q10-7 20 0-10 4-20 0z" fill="${h}"/>`,
  5:`<path d="M28 46c0-32 44-32 44 0-4-12-20-6-26-16-4 8-12 8-18 16z" fill="${h}"/>`,
  6:`<path d="M28 44c0-8 2-12 5-14M72 44c0-8-2-12-5-14" stroke="${h}" stroke-width="6" stroke-linecap="round"/><path d="M38 57q12-9 24 0-3 7-12 3-9 4-12-3z" fill="${h}"/>`,
  7:`<path d="M29 40c2-20 40-20 42 0-12-7-30-7-42 0z" fill="${h}"/><path d="M28 34q22-12 44 0" stroke="${c}" stroke-width="7" fill="none"/>`}[i];
 return `<circle cx="50" cy="50" r="48" fill="${c}"/><circle cx="50" cy="50" r="48" fill="#fff" opacity=".72"/><g>${back}<path d="M16 88q3-20 34-20t34 20A48 48 0 0 1 16 88z" fill="${c}"/><path d="M42 60h16v13q-8 7-16 0z" fill="${s}"/><path d="M29 42c0-28 42-28 42 0 0 34-42 34-42 0z" fill="${s}"/><g fill="#2a2023"><circle cx="41" cy="47" r="3"/><circle cx="59" cy="47" r="3"/></g><path d="M44 62q6 4 12 0" stroke="#8c3b35" stroke-width="2.500" fill="none" stroke-linecap="round"/>${top}</g>`;
}

// Das Opfer: Kreideumriss
const VICTIM = `<circle cx="50" cy="50" r="48" fill="#2b2742"/><circle cx="50" cy="50" r="44" fill="none" stroke="#ff5a64" stroke-width="4" stroke-dasharray="10 6"/><path d="M50 15a10 10 0 0 1 5 19l1 5 17-9q7 0 5 6L61 49l1 13 11 17q1 7-6 6L51 66 38 83q-7 3-8-4l9-17V49l-15-3q-6-4-1-8l18 1 4-5a10 10 0 0 1 5-19z" fill="#fff" fill-opacity=".16" stroke="#fff" stroke-width="4" stroke-linejoin="round"/>`;
