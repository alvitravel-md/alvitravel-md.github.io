
/* International phone selectors */
function initInternationalPhoneInput(inputId){
  const input=document.getElementById(inputId);
  if(!input||typeof window.intlTelInput!=='function') return null;
  const instance=window.intlTelInput(input,{
    initialCountry:'md',
    separateDialCode:true,
    nationalMode:true,
    autoPlaceholder:'aggressive',
    formatAsYouType:true,
    useFullscreenPopup:window.matchMedia('(max-width:700px)').matches,
    loadUtils:()=>import('https://cdn.jsdelivr.net/npm/intl-tel-input@25.12.2/build/js/utils.js')
  });
  input.addEventListener('countrychange',()=>input.setCustomValidity(''));
  input.addEventListener('input',()=>input.setCustomValidity(''));
  return instance;
}
const bookingPhoneIti=initInternationalPhoneInput('phone');
const callbackPhoneIti=initInternationalPhoneInput('callbackPhone');

function getInternationalPhone(inputId,iti){
  const input=document.getElementById(inputId);
  if(!input) return '';
  const raw=input.value.trim();
  if(!raw) return '';
  if(iti){
    const full=iti.getNumber();
    if(full) return full;
  }
  return raw;
}

function trackEvent(name,params={}){
  if(typeof window.gtag==='function') window.gtag('event',name,params);
}

document.addEventListener('click',e=>{
  const a=e.target.closest('a');
  if(!a) return;
  const href=a.getAttribute('href')||'';
  if(href.startsWith('https://wa.me/')) trackEvent('whatsapp_click',{link_url:href,link_text:(a.textContent||'').trim()});
  else if(href.startsWith('tel:')) trackEvent('phone_click',{phone_number:href.replace('tel:','')});
  else if(href.includes('instagram.com/alvitravel.agency')) trackEvent('instagram_click',{link_url:href});
  else if(href.startsWith('mailto:')) trackEvent('email_click',{email:href.replace('mailto:','')});
});

const menuBtn=document.getElementById('menuBtn');
const nav=document.getElementById('nav');
if(menuBtn){
  menuBtn.setAttribute('aria-label','Deschide meniul');
  menuBtn.setAttribute('aria-controls','nav');
  menuBtn.setAttribute('aria-expanded','false');
  menuBtn.addEventListener('click',()=>{
    const open=nav?.classList.toggle('open')||false;
    menuBtn.setAttribute('aria-expanded',String(open));
    menuBtn.setAttribute('aria-label',open?'Închide meniul':'Deschide meniul');
  });
}
document.querySelectorAll('.nav a').forEach(a=>a.addEventListener('click',()=>{
  nav?.classList.remove('open');
  menuBtn?.setAttribute('aria-expanded','false');
  menuBtn?.setAttribute('aria-label','Deschide meniul');
}));
document.addEventListener('click',e=>{
  if(!nav?.classList.contains('open')) return;
  if(nav.contains(e.target)||menuBtn?.contains(e.target)) return;
  nav.classList.remove('open');
  menuBtn?.setAttribute('aria-expanded','false');
  menuBtn?.setAttribute('aria-label','Deschide meniul');
});
document.addEventListener('keydown',e=>{
  if(e.key!=='Escape'||!nav?.classList.contains('open')) return;
  nav.classList.remove('open');
  menuBtn?.setAttribute('aria-expanded','false');
  menuBtn?.setAttribute('aria-label','Deschide meniul');
  menuBtn?.focus();
});

const year=document.getElementById('year');
if(year) year.textContent=new Date().getFullYear();

function scrollToBooking(dest='',offer=''){
  const d=document.getElementById('destination');
  const m=document.getElementById('message');
  if(d&&dest) d.value=dest;
  if(m&&offer) m.value=`Sunt interesat(ă) de oferta: ${offer}.`;
  document.getElementById('booking')?.scrollIntoView({behavior:'smooth',block:'start'});
}
document.querySelectorAll('.offer-trigger').forEach(btn=>btn.addEventListener('click',()=>scrollToBooking(btn.dataset.dest,'')));
document.querySelectorAll('.book-offer,.excursion-trigger').forEach(btn=>btn.addEventListener('click',()=>scrollToBooking(btn.dataset.dest||'',btn.dataset.offer||'')));
document.querySelectorAll('.group-book').forEach(btn=>btn.addEventListener('click',()=>{
  const message=document.getElementById('message');
  if(message) message.value=btn.dataset.group||'Cerere ofertă pentru grup';
}));

document.querySelectorAll('.service-prefill').forEach(btn=>btn.addEventListener('click',()=>{
  const d=document.getElementById('destination');
  const m=document.getElementById('message');
  const wanted=btn.dataset.dest||'Nu sunt sigur';
  if(d){
    const match=[...d.options].find(o=>o.value===wanted);
    if(match) d.value=match.value;
  }
  if(m) m.value=btn.dataset.message||'';
  document.getElementById('booking')?.scrollIntoView({behavior:'smooth',block:'start'});
  setTimeout(()=>document.getElementById('name')?.focus({preventScroll:true}),420);
}));

const callbackForm=document.getElementById('callbackForm');
callbackForm?.addEventListener('submit',async e=>{
  e.preventDefault();
  if(!callbackForm.reportValidity())return;
  const phone=getInternationalPhone('callbackPhone',callbackPhoneIti);
  const endpoint=(window.ALVI_LEAD_ENDPOINT||'').trim();
  const button=callbackForm.querySelector('button[type="submit"]');
  const small=callbackForm.querySelector('small');
  if(!phone){if(small)small.textContent='Verifică numărul de telefon.';return}
  const whatsapp='https://wa.me/37368004449?text='+encodeURIComponent(
    'Bună ziua, AlviTravel! Vă rog să mă sunați la '+phone+'.');
  const offerDirectConfirmation=()=>{
    if(small){
      small.replaceChildren(document.createTextNode('Nu putem confirma automat primirea solicitării. Pentru siguranță, '));
      const link=document.createElement('a');link.href=whatsapp;link.target='_blank';link.rel='noopener';
      link.textContent='confirmă pe WhatsApp ↗';link.style.textDecoration='underline';
      small.append(link,document.createTextNode(' sau sună la 060 88 44 46.'));
    }
    if(button){button.disabled=true;button.textContent='Confirmă prin WhatsApp ↓'}
    trackEvent('callback_confirmation_required',{source:'homepage'});
  };
  if(!endpoint){offerDirectConfirmation();return}
  if(button){button.disabled=true;button.textContent='Se verifică…'}
  try{
    const payload=new URLSearchParams({
      siteKey:'alvitravel-web-2026',name:'Solicitare apel',phone,
      destination:'',date:'',adults:'0',children:'0',childAges:'',budget:'',
      message:'Solicitare apel',source:'callback-homepage'
    });
    const response=await fetch(endpoint,{
      method:'POST',mode:'no-cors',
      headers:{'Content-Type':'application/x-www-form-urlencoded;charset=UTF-8'},
      body:payload.toString(),keepalive:true
    });
    // Cross-origin opaque responses do NOT confirm that Apps Script saved a lead.
    if(!response||response.type==='opaque'||response.status===0){offerDirectConfirmation();return}
    if(!response.ok)throw Error('Server: '+response.status);
    callbackForm.reset();
    if(button){button.disabled=false;button.textContent='Trimis și confirmat ✓'}
    if(small)small.textContent='Cererea de apel a fost confirmată de server.';
    trackEvent('callback_saved',{source:'homepage'});
  }catch(err){
    if(button){button.disabled=false;button.textContent='Încearcă din nou'}
    if(small)small.textContent='Cererea nu a fost confirmată. Încearcă din nou sau contactează-ne pe WhatsApp: '+phone+'.';
    trackEvent('callback_save_error',{source:'homepage'});
  }
});
document.querySelectorAll('.destination-card[data-destination]').forEach(card=>card.addEventListener('click',()=>{
  const d=document.getElementById('destination');
  if(!d) return;
  const wanted=card.dataset.destination||'';
  const match=[...d.options].find(o=>o.value===wanted);
  if(match) d.value=match.value;
}));

const quickForm=document.getElementById('quickForm');
quickForm?.addEventListener('submit',e=>{
  e.preventDefault();
  const d=document.getElementById('qDestination')?.value||'Nu sunt sigur';
  const transport=document.getElementById('qTransport')?.value||'Oricare';
  const dt=document.getElementById('qDate')?.value||'';
  const p=Math.max(1,parseInt(document.getElementById('qPeople')?.value||'2',10)||2);
  const b=document.getElementById('qBudget')?.value||'';
  trackEvent('quick_search_submit',{destination:d,transport,people:p,budget:b||'nespecificat'});
  const destination=document.getElementById('destination');
  const match=destination?[...destination.options].find(o=>o.value===d):null;
  if(match) destination.value=match.value;
  const date=document.getElementById('date'); if(date) date.value=dt;
  const adults=document.getElementById('adults'); if(adults) adults.value=String(p);
  const budget=document.getElementById('budget'); if(budget&&b) budget.value=b;
  const message=document.getElementById('message');
  if(message&&transport&&transport!=='Oricare'&&!message.value.trim()) message.value='Transport preferat: '+transport;
  document.getElementById('booking')?.scrollIntoView({behavior:'smooth',block:'start'});
  setTimeout(()=>document.getElementById('name')?.focus({preventScroll:true}),450);
});

const childrenInput=document.getElementById('children');
const childrenAgesWrap=document.getElementById('childrenAgesWrap');
const childrenAgesList=document.getElementById('childrenAgesList');

function getSelectedChildAges(){
  return [...(childrenAgesList?.querySelectorAll('select[data-child-age]')||[])].map(select=>select.value);
}
function renderChildAgeFields(){
  if(!childrenInput||!childrenAgesWrap||!childrenAgesList) return;
  const previous=getSelectedChildAges();
  const count=Math.max(0,Math.min(10,parseInt(childrenInput.value,10)||0));
  childrenInput.value=String(count);
  childrenAgesList.innerHTML='';
  if(count===0){
    childrenAgesWrap.hidden=true;
    return;
  }
  childrenAgesWrap.hidden=false;
  for(let i=0;i<count;i++){
    const field=document.createElement('div');
    field.className='field child-age-field';
    const label=document.createElement('label');
    label.htmlFor=`childAge${i+1}`;
    label.textContent=`Vârsta copilului ${i+1}`;
    const select=document.createElement('select');
    select.id=`childAge${i+1}`;
    select.name=`childAge${i+1}`;
    select.dataset.childAge=String(i+1);
    select.required=true;
    select.setAttribute('aria-label',`Vârsta copilului ${i+1}`);
    const placeholder=document.createElement('option');
    placeholder.value='';
    placeholder.textContent='Selectează vârsta';
    placeholder.disabled=true;
    placeholder.selected=!previous[i];
    select.appendChild(placeholder);
    for(let age=0;age<=17;age++){
      const option=document.createElement('option');
      option.value=String(age);
      option.textContent=age===0?'Sub 1 an':age===1?'1 an':`${age} ani`;
      if(previous[i]===String(age)) option.selected=true;
      select.appendChild(option);
    }
    field.append(label,select);
    childrenAgesList.appendChild(field);
  }
}
childrenInput?.addEventListener('input',renderChildAgeFields);
childrenInput?.addEventListener('change',renderChildAgeFields);
renderChildAgeFields();

const bookingForm=document.getElementById('bookingForm');
const bookingResult=document.getElementById('bookingResult');
const bookingWhatsApp=document.getElementById('bookingWhatsApp');
const bookingEmail=document.getElementById('bookingEmail');
const bookingEdit=document.getElementById('bookingEdit');

bookingForm?.addEventListener('submit',async e=>{
  e.preventDefault();
  if(!bookingForm.reportValidity()) return;
  if(document.getElementById('website')?.value) return;
  const name=document.getElementById('name')?.value.trim()||'';
  const phone=getInternationalPhone('phone',bookingPhoneIti);
  const destination=document.getElementById('destination')?.value||'';
  const date=document.getElementById('date')?.value||'flexibilă';
  const adults=document.getElementById('adults')?.value||'1';
  const children=document.getElementById('children')?.value||'0';
  const childAges=getSelectedChildAges();
  const budget=document.getElementById('budget')?.value||'nespecificat';
  const message=document.getElementById('message')?.value.trim()||'-';
  const source=new URLSearchParams(window.location.search).get('utm_source')||document.referrer||window.location.pathname;
  const endpoint=(window.ALVI_LEAD_ENDPOINT||'').trim();
  if(endpoint){
    const payload=new URLSearchParams({
      siteKey:'alvitravel-web-2026',
      website:document.getElementById('website')?.value||'',
      name,phone,destination,date,
      adults:String(Number(adults)||0),
      children:String(Number(children)||0),
      childAges:childAges.join(', '),
      budget,message,source
    });
    try{
      const response=await fetch(endpoint,{
        method:'POST',
        mode:'no-cors',
        headers:{'Content-Type':'application/x-www-form-urlencoded;charset=UTF-8'},
        body:payload.toString(),
        keepalive:true
      });
      // The static site cannot verify delivery from an opaque response.
      if(response&&response.ok&&response.type!=='opaque') trackEvent('lead_saved',{destination});
      else trackEvent('lead_delivery_unconfirmed',{destination});
    }catch(err){
      console.error('Lead endpoint unavailable',err);
      trackEvent('lead_save_error',{destination});
    }
  }
  trackEvent('lead_prepare',{destination,adults:Number(adults)||0,children:Number(children)||0});
  const childAgesLine=childAges.length?`\nVârste copii: ${childAges.map((age,index)=>`Copil ${index+1}: ${age==='0'?'sub 1 an':age+' ani'}`).join(', ')}`:'';
  const text=`Bună ziua, AlviTravel!\n\nDoresc o ofertă de vacanță.\nNume: ${name}\nTelefon: ${phone}\nDestinație: ${destination}\nData: ${date}\nAdulți: ${adults}\nCopii: ${children}${childAgesLine}\nBuget: ${budget}\nDetalii: ${message}`;
  if(bookingWhatsApp) bookingWhatsApp.href=`https://wa.me/37368004449?text=${encodeURIComponent(text)}`;
  if(bookingEmail) bookingEmail.href=`mailto:alvitravel.agency@gmail.com?subject=${encodeURIComponent('Cerere ofertă AlviTravel — '+destination)}&body=${encodeURIComponent(text)}`;
  bookingForm.hidden=true;
  if(bookingResult) bookingResult.hidden=false;
  bookingResult?.scrollIntoView({behavior:'smooth',block:'center'});
});

bookingEdit?.addEventListener('click',()=>{
  if(bookingResult) bookingResult.hidden=true;
  if(bookingForm) bookingForm.hidden=false;
  bookingForm?.scrollIntoView({behavior:'smooth',block:'center'});
});

function applyBookingUrlState(){
  const params=new URLSearchParams(window.location.search);
  const preDest=params.get('destination');
  const destinationSelect=document.getElementById('destination');
  if(preDest&&destinationSelect){
    const match=[...destinationSelect.options].find(o=>o.value.toLowerCase()===preDest.toLowerCase());
    if(match) destinationSelect.value=match.value;
  }
  if(window.location.hash==='#booking'){
    requestAnimationFrame(()=>setTimeout(()=>document.getElementById('booking')?.scrollIntoView({behavior:'smooth',block:'start'}),220));
  }
}
applyBookingUrlState();
window.addEventListener('load',applyBookingUrlState);

const pageTranslations={
  en:{
    'Credite fotografii':'Photo credits','Recenzii selectate din octombrie 2026. Pentru cele mai noi recenzii, consultă Google Maps.':'Selected reviews from October 2026. Visit Google Maps for the latest reviews.',
    "Destinații":"Destinations",
    "Cele mai populare destinații":"Most popular destinations",
    "Explorează destinația →":"Explore destination →",
    "Creta • Vacanță la mare":"Crete • Beach holidays",
    "Te sunăm noi":"We call you",
    "Nu trimitem datele fără confirmarea ta.":"We only use your details after you confirm.",
    "Apasă butonul pentru a solicita apelul. Dacă nu putem confirma primirea, folosește WhatsApp.":"Submit a call request. If we cannot confirm receipt, use WhatsApp.",
    "Introdu numărul, iar noi îți pregătim cererea de apel. O confirmi în formular înainte ca datele să fie folosite.":"Leave your number to request a call. If automated receipt cannot be confirmed, use WhatsApp or call us.",
    "Pentru confirmarea recepționării, trimite solicitarea prin WhatsApp sau email ori sună-ne. Cererea nu este rezervare confirmată.":"To confirm receipt, send the request via WhatsApp or email, or call us. This is not a confirmed booking.",
    "Când? 🔒":"When? 🔒",
    "Ce preț? 🔒":"What price? 🔒",
    "REVEAL SĂPTĂMÂNA VIITOARE":"COMING SOON",
    "Excursii care merită trăite":"Day trips worth experiencing",
    "Vacanțe alese pentru tine":"Handpicked holidays for you",
    "Solicită oferta":"Request a quote",
    "Preț orientativ":"Indicative price",
    "Descoperă cramele Cricova, panorama de la Orheiul Vechi și arhitectura Mănăstirii Curchi, într-un traseu adaptat programului tău.":"Discover Cricova's cellars, Old Orhei's scenery and Curchi Monastery, with a route tailored to your schedule.",
    "Un traseu relaxant între galeriile Mileștii Mici și liniștea Mănăstirii Căpriana. Vizitele și degustările se stabilesc la cerere.":"A relaxed route from Mileștii Mici's wine cellars to Căpriana Monastery. Visits and tastings are arranged on request.",
    "Explorează Cetatea Soroca și patrimoniul cultural al nordului Moldovei. Itinerarul poate fi personalizat pentru cupluri și grupuri.":"Explore Soroca Fortress and the cultural heritage of northern Moldova. The itinerary can be customized for couples and groups.",
    "Patrimoniu și natură":"Heritage and nature",
    "Traseu flexibil":"Flexible itinerary",
    "Vinuri și tradiții":"Wines and traditions",
    "Program la cerere":"Schedule on request",
    "Istorie medievală":"Medieval history",
    "Excursie culturală":"Cultural excursion",
    "Scrie pe WhatsApp":"Message on WhatsApp",
    '🇹🇷 Turcia':'🇹🇷 Turkey','🇬🇷 Grecia':'🇬🇷 Greece','🇪🇬 Egipt':'🇪🇬 Egypt','Blog':'Blog','Despre noi':'About us','Recenzii':'Reviews','Contact':'Contact','Rezervă acum':'Book now','☰':'☰',
    '✈ Din 2015 • Chișinău':'✈ Since 2015 • Chișinău','Vacanțe din Chișinău cu':'Holidays from Chișinău with',
    'Turcia • Grecia • Egipt • Excursii cu plecare din Chișinău. Găsim vacanța potrivită pentru bugetul, perioada și stilul tău de călătorie.':'Turkey • Greece • Egypt • Tours departing from Chișinău. We find the right trip for your budget, dates and travel style.',
    'Vezi ofertele':'View offers','Cere o ofertă':'Request an offer','Alege mai repede':'Choose faster','Ce fel de călătorie cauți?':'What kind of trip are you looking for?','Vacanțe la mare':'Beach holidays','Pentru grupuri':'For groups','Ajută-mă să aleg':'Help me choose','plus oferte personalizate':'plus custom offers','comunicare în 3 limbi':'communication in 3 languages','Te sunăm noi':'We call you','Preferi să vorbești direct cu un consultant?':'Prefer to speak directly with a consultant?','Introdu numărul, iar noi îți pregătim cererea de apel. O confirmi în formular înainte ca datele să fie folosite.':'Enter your number and we will prepare a callback request. You confirm it in the form before your data is used.','Vreau să fiu sunat':'Call me','Nu trimitem datele fără confirmarea ta.':'We do not send your data without your confirmation.','☎ Sună':'☎ Call','experiență':'experience','răspuns rapid':'fast reply',
    'Destinație':'Destination','Transport':'Transport','Data plecării':'Departure date','Persoane':'Travellers','Buget':'Budget','Găsește vacanța':'Find my holiday','Cere preț actual':'Request current price',
    '🇹🇷 Turcia':'🇹🇷 Turkey','🇬🇷 Grecia':'🇬🇷 Greece','🇪🇬 Egipt':'🇪🇬 Egypt','🇧🇬 Bulgaria':'🇧🇬 Bulgaria','🇲🇪 Muntenegru':'🇲🇪 Montenegro','🇷🇴 România':'🇷🇴 Romania','🇪🇸 Spania':'🇪🇸 Spain','🇮🇹 Italia':'🇮🇹 Italy','🇫🇷 Franța':'🇫🇷 France',
    'Excursie':'Tour','Nu sunt sigur':'Not sure','Oricare':'Any','Avion':'Plane','Autocar':'Coach','până la €500':'up to €500',
    'Consultanță rapidă':'Fast consultation','WhatsApp & telefon':'WhatsApp & phone','Vacanțe personalizate':'Tailored holidays','după buget și stil':'by budget and style','Suport pe traseu':'Travel support','înainte și în vacanță':'before and during your trip','30 recenzii Google ↗':'30 Google reviews ↗',
    'Destinații populare':'Popular destinations','9 destinații pentru mare, munte și city break':'9 destinations for seaside, mountains and city breaks','AlviTravel poate organiza vacanțe oriunde. Alege una dintre destinațiile de mai jos sau cere o ofertă pentru orice alt loc.':'AlviTravel can arrange holidays anywhere. Choose one of the destinations below or request an offer for any other place.',
    '🇹🇷 ✈️ Zbor din Chișinău':'🇹🇷 ✈️ Flight from Chișinău','🇬🇷 ✈️ Zbor din Chișinău':'🇬🇷 ✈️ Flight from Chișinău','🇪🇬 ✈️ Zbor din Chișinău':'🇪🇬 ✈️ Flight from Chișinău','🇧🇬 🚌 / ✈️ din Chișinău':'🇧🇬 🚌 / ✈️ from Chișinău','🇲🇪 ✈️ Adriatica':'🇲🇪 ✈️ Adriatic','🇷🇴 🚌 / 🚗 aproape':'🇷🇴 🚌 / 🚗 nearby','🇪🇸 ✈️ City break & mare':'🇪🇸 ✈️ City break & sea','🇮🇹 ✈️ Orașe & coastă':'🇮🇹 ✈️ Cities & coast','🇫🇷 ✈️ City break & Riviera':'🇫🇷 ✈️ City break & Riviera',
    'All Inclusive':'All Inclusive','Soare & mare':'Sun & sea','Soare tot anul':'Year-round sun','Mare & familie':'Sea & family','Mare & munte':'Sea & mountains','Munte & city break':'Mountains & city break','Mediterranean':'Mediterranean','City break & mare':'City break & sea','Orașe & coastă':'Cities & coast',
    'Explorează Turcia →':'Explore Turkey →','Explorează Grecia →':'Explore Greece →','Explorează Egipt →':'Explore Egypt →','Cere ofertă →':'Request offer →',
    'Nisipurile de Aur • Sunny Beach • Nessebar':'Golden Sands • Sunny Beach • Nessebar','Brașov • Sinaia • București • Constanța':'Brașov • Sinaia • Bucharest • Constanța','Roma • Amalfi • Sicilia • Milano':'Rome • Amalfi • Sicily • Milan','Paris • Nisa • Coasta de Azur':'Paris • Nice • French Riviera',
    'Excursii din Chișinău':'Tours from Chișinău','3 idei populare pentru o zi memorabilă':'3 popular ideas for a memorable day','Traseele, datele și transportul se confirmă la cerere în funcție de disponibilitate.':'Routes, dates and transport are confirmed on request, subject to availability.',
    '🍷 Cultură & vin':'🍷 Culture & wine','🍇 Enogastronomic':'🍇 Wine & gastronomy','🏰 Cultural':'🏰 Cultural','O zi cu galerii subterane, peisaje spectaculoase și patrimoniu moldovenesc.':'A day of underground galleries, spectacular scenery and Moldovan heritage.','Combinație de vinuri locale, tradiții și un traseu relaxant în afara Chișinăului.':'Local wines, traditions and a relaxing route outside Chișinău.','Soroca • Cetatea Soroca • Arta Rustică':'Soroca • Soroca Fortress • Rustic Art','Istorie, cetate medievală și obiective culturale într-o excursie de o zi.':'History, a medieval fortress and cultural sights on a one-day trip.','Cere ofertă':'Request offer',
    'Oferte recomandate':'Recommended offers','Vacanțe populare':'Popular holidays','Prețurile sunt orientative și se confirmă în funcție de data plecării, hotel și disponibilitate.':'Prices are indicative and confirmed according to departure date, hotel and availability.','7 nopți':'7 nights','✈️ Zbor incl.':'✈️ Flight incl.','🏨 Hotel 4–5★':'🏨 4–5★ hotel','🏨 Hotel selectat':'🏨 Selected hotel','🏖 Plajă':'🏖 Beach','🏨 Resort 4–5★':'🏨 4–5★ resort','🚌 Transfer':'🚌 Transfer','Zbor, transfer și hotel selectat la cerere.':'Flight, transfer and selected hotel on request.','Hoteluri pentru cupluri, familii și grupuri.':'Hotels for couples, families and groups.','Resorturi, plaje superbe și temperaturi excelente.':'Resorts, beautiful beaches and excellent temperatures.','Vezi detalii':'View details',
    'De ce AlviTravel':'Why AlviTravel','Planificare simplă, suport real':'Simple planning, real support','Un proces clar de la prima întrebare până la revenirea acasă.':'A clear process from your first question until you return home.','Oferte potrivite':'Suitable offers','Filtrăm variantele în funcție de buget, perioadă și preferințe.':'We filter options by budget, dates and preferences.','Hoteluri selectate':'Selected hotels','Comparații clare între locații, regimuri de masă și facilități.':'Clear comparisons of locations, meal plans and facilities.','Comunicare rapidă':'Fast communication','Discuții simple prin WhatsApp, telefon și mesaje directe.':'Easy communication via WhatsApp, phone and direct messages.','Asistență':'Assistance','Suport înainte de plecare și pe parcursul călătoriei.':'Support before departure and throughout the trip.',
    'Pentru grupuri':'For groups','Călătorii organizate pentru școli și companii':'Organized travel for schools and companies','Spune-ne numărul de persoane, perioada și bugetul. Construim o variantă potrivită grupului, fără obligația de a rezerva.':'Tell us the group size, dates and budget. We build a suitable option with no obligation to book.','Excursii pentru elevi și grupuri':'Trips for students and groups','Trasee educative, excursii de o zi și programe adaptate vârstei și dimensiunii grupului.':'Educational routes, day trips and programs adapted to the age and size of the group.','Program adaptat grupului':'Program tailored to the group','Transport și cazare la cerere':'Transport and accommodation on request','Destinații în Moldova, România și Europa':'Destinations in Moldova, Romania and Europe','Cere ofertă pentru grup':'Request a group offer','Călătorii pentru companii':'Corporate travel','City break-uri, team building-uri și deplasări de grup construite în jurul obiectivului și bugetului companiei.':'City breaks, team buildings and group trips built around the company’s goals and budget.','Program personalizat':'Custom program','Opțiuni pentru grupuri mici și mari':'Options for small and large groups','Suport de la alegere până la revenire':'Support from selection to return','Cere ofertă corporate':'Request corporate offer','Din 2015':'Since 2015','experiență în turism':'tourism experience','Despre AlviTravel':'About AlviTravel','Călătorii fără griji, din 2015':'Stress-free travel since 2015','AlviTravel este o agenție de turism din Chișinău care ajută clienții să aleagă vacanțe potrivite pentru bugetul și preferințele lor. Oferim consultanță rapidă, suport și recomandări clare înainte de plecare.':'AlviTravel is a travel agency in Chișinău helping clients choose holidays that match their budget and preferences. We provide fast consultation, support and clear recommendations before departure.','Google rating':'Google rating','recenzii':'reviews','activi din':'active since','Cere consultanță':'Request consultation',
    'Ce spun clienții':'What our clients say','Google: 5.0 ★ • 30 recenzii ↗':'Google: 5.0 ★ • 30 reviews ↗','Google Review':'Google Review','„Personal amabil, profesionist și atent la toate detaliile. Comunicarea a fost excelentă.”':'“Friendly, professional staff attentive to every detail. Communication was excellent.”','„Vacanța a fost organizată impecabil, iar locația din Spania a fost incredibilă.”':'“The holiday was organized flawlessly, and the location in Spain was incredible.”','„Cei mai buni când vine vorba de călătorii reușite. Suport pe tot parcursul traseului.”':'“Excellent for successful trips, with support throughout the journey.”',
    'Rezervare / Cerere ofertă':'Booking / Offer request','Spune-ne ce vacanță îți dorești':'Tell us what kind of holiday you want','Completează cererea aici. Nu te redirecționăm automat — după completare alegi dacă vrei să continui pe WhatsApp, prin apel sau prin email.':'Complete the request here. We will not redirect you automatically — after completing it, you choose WhatsApp, phone or email.','✓ Răspuns rapid':'✓ Fast reply','✓ Recomandări după buget':'✓ Recommendations by budget','✓ Fără obligația de a cumpăra':'✓ No obligation to buy','✓ Potrivit pentru cupluri, familii și grupuri':'✓ Suitable for couples, families and groups','Nume':'Name','Telefon':'Phone','Europa / altă destinație':'Europe / other destination','Data plecării':'Departure date','Adulți':'Adults','Copii':'Children','Buget aproximativ':'Approximate budget','Mesaj':'Message','Continuă cererea':'Continue request','Nu vei fi redirecționat automat către o aplicație externă.':'You will not be redirected automatically to an external app.','(opțional)':'(optional)','Nu știi data exactă? Lasă câmpul liber.':'Not sure of the exact date? Leave this field blank.','✓ Data plecării poate rămâne flexibilă':'✓ Departure date can remain flexible','Confirm că am luat cunoștință de':'I confirm that I have read the','Politica de confidențialitate':'Privacy Policy','privind modul în care sunt folosite datele necesare soluționării cererii mele.':'regarding how the data needed to handle my request is used.','Cererea este pregătită':'Your request is ready','Alege cum vrei să continui. Rămâi pe site până când selectezi una dintre opțiuni.':'Choose how you want to continue. You stay on the site until you select an option.','Sună 060 88 44 46':'Call 060 88 44 46','Email':'Email','← Modifică cererea':'← Edit request',
    'AlviTravel, Chișinău':'AlviTravel, Chișinău','Strada Alexandru cel Bun 7, of. 410, MD-2001, Republica Moldova':'7 Alexandru cel Bun Street, office 410, MD-2001, Republic of Moldova','Vezi pe hartă':'View on map','AlviTravel. Toate drepturile rezervate.':'AlviTravel. All rights reserved.','Confidențialitate':'Privacy','Cookies':'Cookies','Termeni':'Terms','Setări cookies':'Cookie settings','Informații legale':'Legal information',
    'Limba site-ului':'Site language','Sună AlviTravel':'Call AlviTravel','Vezi recenziile AlviTravel pe Google Maps':'View AlviTravel reviews on Google Maps','Harta AlviTravel':'AlviTravel map','Numele tău':'Your name','Hotel, regim de masă, oraș de plecare etc.':'Hotel, meal plan, departure city, etc.'
  },
  ru:{
    'Credite fotografii':'Фото и лицензии','Recenzii selectate din octombrie 2026. Pentru cele mai noi recenzii, consultă Google Maps.':'Избранные отзывы за октябрь 2026 года. Актуальные отзывы смотрите в Google Картах.',
    "Destinații":"Направления",
    "Cele mai populare destinații":"Популярные направления",
    "Explorează destinația →":"Открыть направление →",
    "Creta • Vacanță la mare":"Крит • Пляжный отдых",
    "Apasă butonul pentru a solicita apelul. Dacă nu putem confirma primirea, folosește WhatsApp.":"Отправьте запрос на звонок. Если получение не подтвердится, воспользуйтесь WhatsApp.",
    "Introdu numărul, iar noi îți pregătim cererea de apel. O confirmi în formular înainte ca datele să fie folosite.":"Оставьте номер для обратного звонка. Если подтверждение недоступно, используйте WhatsApp или позвоните нам.",
    "Pentru confirmarea recepționării, trimite solicitarea prin WhatsApp sau email ori sună-ne. Cererea nu este rezervare confirmată.":"Для подтверждения отправьте запрос в WhatsApp или по электронной почте либо позвоните. Это ещё не бронирование.",
    "Când? 🔒":"Когда? 🔒",
    "Ce preț? 🔒":"Цена? 🔒",
    "REVEAL SĂPTĂMÂNA VIITOARE":"СКОРО",
    "Excursii care merită trăite":"Экскурсии, которые стоит посетить",
    "Vacanțe alese pentru tine":"Отдых, подобранный для вас",
    "Solicită oferta":"Запросить предложение",
    "Preț orientativ":"Ориентировочная цена",
    "Descoperă cramele Cricova, panorama de la Orheiul Vechi și arhitectura Mănăstirii Curchi, într-un traseu adaptat programului tău.":"Откройте для себя винные подвалы Крикова, виды Старого Орхея и монастырь Курки по удобному маршруту.",
    "Un traseu relaxant între galeriile Mileștii Mici și liniștea Mănăstirii Căpriana. Vizitele și degustările se stabilesc la cerere.":"Спокойная поездка от винных подвалов Милештий Мичь до монастыря Кэприяна. Посещения и дегустации по запросу.",
    "Explorează Cetatea Soroca și patrimoniul cultural al nordului Moldovei. Itinerarul poate fi personalizat pentru cupluri și grupuri.":"Исследуйте Сорокскую крепость и культурное наследие севера Молдовы. Маршрут адаптируется для пар и групп.",
    "Patrimoniu și natură":"Наследие и природа",
    "Traseu flexibil":"Гибкий маршрут",
    "Vinuri și tradiții":"Вино и традиции",
    "Program la cerere":"Программа по запросу",
    "Istorie medievală":"Средневековая история",
    "Excursie culturală":"Культурная экскурсия",
    "Scrie pe WhatsApp":"Написать в WhatsApp",
    '🇹🇷 Turcia':'🇹🇷 Турция','🇬🇷 Grecia':'🇬🇷 Греция','🇪🇬 Egipt':'🇪🇬 Египет','Blog':'Блог','Despre noi':'О нас','Recenzii':'Отзывы','Contact':'Контакты','Rezervă acum':'Забронировать','✈ Din 2015 • Chișinău':'✈ С 2015 года • Кишинёв','Vacanțe din Chișinău cu':'Отдых из Кишинёва с','Turcia • Grecia • Egipt • Excursii cu plecare din Chișinău. Găsim vacanța potrivită pentru bugetul, perioada și stilul tău de călătorie.':'Турция • Греция • Египет • Экскурсии из Кишинёва. Подберём поездку под ваш бюджет, даты и стиль отдыха.','Vezi ofertele':'Смотреть предложения','Cere o ofertă':'Запросить предложение','Alege mai repede':'Выберите быстрее','Ce fel de călătorie cauți?':'Какое путешествие вы ищете?','Vacanțe la mare':'Отдых на море','Pentru grupuri':'Для групп','Ajută-mă să aleg':'Помогите выбрать','plus oferte personalizate':'плюс индивидуальные предложения','comunicare în 3 limbi':'общение на 3 языках','Te sunăm noi':'Мы вам позвоним','Preferi să vorbești direct cu un consultant?':'Предпочитаете поговорить с консультантом?','Introdu numărul, iar noi îți pregătim cererea de apel. O confirmi în formular înainte ca datele să fie folosite.':'Введите номер, и мы подготовим запрос на звонок. Вы подтвердите его в форме до использования данных.','Vreau să fiu sunat':'Перезвоните мне','Nu trimitem datele fără confirmarea ta.':'Мы не отправляем данные без вашего подтверждения.','☎ Sună':'☎ Позвонить','experiență':'опыт','răspuns rapid':'быстрый ответ',
    'Destinație':'Направление','Transport':'Транспорт','Data plecării':'Дата выезда','Persoane':'Путешественники','Buget':'Бюджет','Găsește vacanța':'Найти отдых','Cere preț actual':'Узнать актуальную цену','🇧🇬 Bulgaria':'🇧🇬 Болгария','🇲🇪 Muntenegru':'🇲🇪 Черногория','🇷🇴 România':'🇷🇴 Румыния','🇪🇸 Spania':'🇪🇸 Испания','🇮🇹 Italia':'🇮🇹 Италия','🇫🇷 Franța':'🇫🇷 Франция','Excursie':'Экскурсия','Nu sunt sigur':'Не уверен','Oricare':'Любой','Avion':'Самолёт','Autocar':'Автобус','până la €500':'до €500',
    'Consultanță rapidă':'Быстрая консультация','WhatsApp & telefon':'WhatsApp и телефон','Vacanțe personalizate':'Индивидуальные поездки','după buget și stil':'по бюджету и стилю','Suport pe traseu':'Поддержка в поездке','înainte și în vacanță':'до и во время отдыха','30 recenzii Google ↗':'30 отзывов Google ↗',
    'Destinații populare':'Популярные направления','9 destinații pentru mare, munte și city break':'9 направлений: море, горы и city break','AlviTravel poate organiza vacanțe oriunde. Alege una dintre destinațiile de mai jos sau cere o ofertă pentru orice alt loc.':'AlviTravel может организовать поездку практически куда угодно. Выберите направление ниже или запросите предложение для другого места.',
    '🇹🇷 ✈️ Zbor din Chișinău':'🇹🇷 ✈️ Вылет из Кишинёва','🇬🇷 ✈️ Zbor din Chișinău':'🇬🇷 ✈️ Вылет из Кишинёва','🇪🇬 ✈️ Zbor din Chișinău':'🇪🇬 ✈️ Вылет из Кишинёва','🇧🇬 🚌 / ✈️ din Chișinău':'🇧🇬 🚌 / ✈️ из Кишинёва','🇲🇪 ✈️ Adriatica':'🇲🇪 ✈️ Адриатика','🇷🇴 🚌 / 🚗 aproape':'🇷🇴 🚌 / 🚗 рядом','🇪🇸 ✈️ City break & mare':'🇪🇸 ✈️ City break и море','🇮🇹 ✈️ Orașe & coastă':'🇮🇹 ✈️ Города и побережье','🇫🇷 ✈️ City break & Riviera':'🇫🇷 ✈️ City break и Ривьера',
    'Soare & mare':'Солнце и море','Soare tot anul':'Солнце круглый год','Mare & familie':'Море и семья','Mare & munte':'Море и горы','Munte & city break':'Горы и city break','City break & mare':'City break и море','Orașe & coastă':'Города и побережье','Explorează Turcia →':'Открыть Турцию →','Explorează Grecia →':'Открыть Грецию →','Explorează Egipt →':'Открыть Египет →','Cere ofertă →':'Запросить предложение →',
    'Nisipurile de Aur • Sunny Beach • Nessebar':'Золотые Пески • Sunny Beach • Несебр','Brașov • Sinaia • București • Constanța':'Брашов • Синая • Бухарест • Констанца','Roma • Amalfi • Sicilia • Milano':'Рим • Амальфи • Сицилия • Милан','Paris • Nisa • Coasta de Azur':'Париж • Ницца • Лазурный берег',
    'Excursii din Chișinău':'Экскурсии из Кишинёва','3 idei populare pentru o zi memorabilă':'3 популярных идеи для запоминающегося дня','Traseele, datele și transportul se confirmă la cerere în funcție de disponibilitate.':'Маршруты, даты и транспорт подтверждаются по запросу в зависимости от наличия.','🍷 Cultură & vin':'🍷 Культура и вино','🍇 Enogastronomic':'🍇 Вино и гастрономия','🏰 Cultural':'🏰 Культура','O zi cu galerii subterane, peisaje spectaculoase și patrimoniu moldovenesc.':'День с подземными галереями, красивыми пейзажами и молдавским наследием.','Combinație de vinuri locale, tradiții și un traseu relaxant în afara Chișinăului.':'Местные вина, традиции и спокойный маршрут за пределами Кишинёва.','Soroca • Cetatea Soroca • Arta Rustică':'Сорока • Сорокская крепость • Arta Rustică','Istorie, cetate medievală și obiective culturale într-o excursie de o zi.':'История, средневековая крепость и культурные объекты в однодневной экскурсии.','Cere ofertă':'Запросить предложение',
    'Oferte recomandate':'Рекомендуемые предложения','Vacanțe populare':'Популярный отдых','Prețurile sunt orientative și se confirmă în funcție de data plecării, hotel și disponibilitate.':'Цены ориентировочные и подтверждаются в зависимости от даты выезда, отеля и наличия.','7 nopți':'7 ночей','✈️ Zbor incl.':'✈️ Перелёт включён','🏨 Hotel 4–5★':'🏨 Отель 4–5★','🏨 Hotel selectat':'🏨 Подобранный отель','🏖 Plajă':'🏖 Пляж','🏨 Resort 4–5★':'🏨 Курорт 4–5★','🚌 Transfer':'🚌 Трансфер','Zbor, transfer și hotel selectat la cerere.':'Перелёт, трансфер и отель подбираются по запросу.','Hoteluri pentru cupluri, familii și grupuri.':'Отели для пар, семей и групп.','Resorturi, plaje superbe și temperaturi excelente.':'Курорты, красивые пляжи и отличная погода.','Vezi detalii':'Подробнее',
    'De ce AlviTravel':'Почему AlviTravel','Planificare simplă, suport real':'Простое планирование, реальная поддержка','Un proces clar de la prima întrebare până la revenirea acasă.':'Понятный процесс от первого вопроса до возвращения домой.','Oferte potrivite':'Подходящие предложения','Filtrăm variantele în funcție de buget, perioadă și preferințe.':'Подбираем варианты по бюджету, датам и предпочтениям.','Hoteluri selectate':'Подобранные отели','Comparații clare între locații, regimuri de masă și facilități.':'Понятное сравнение расположения, питания и удобств.','Comunicare rapidă':'Быстрая связь','Discuții simple prin WhatsApp, telefon și mesaje directe.':'Удобное общение через WhatsApp, телефон и сообщения.','Asistență':'Поддержка','Suport înainte de plecare și pe parcursul călătoriei.':'Поддержка до выезда и во время путешествия.',
    'Pentru grupuri':'Для групп','Călătorii organizate pentru școli și companii':'Организованные поездки для школ и компаний','Spune-ne numărul de persoane, perioada și bugetul. Construim o variantă potrivită grupului, fără obligația de a rezerva.':'Сообщите количество людей, период и бюджет. Мы подготовим подходящий вариант без обязательства бронировать.','Excursii pentru elevi și grupuri':'Экскурсии для школьников и групп','Trasee educative, excursii de o zi și programe adaptate vârstei și dimensiunii grupului.':'Образовательные маршруты, однодневные экскурсии и программы с учетом возраста и размера группы.','Program adaptat grupului':'Программа под группу','Transport și cazare la cerere':'Транспорт и проживание по запросу','Destinații în Moldova, România și Europa':'Направления в Молдове, Румынии и Европе','Cere ofertă pentru grup':'Запросить предложение для группы','Călătorii pentru companii':'Поездки для компаний','City break-uri, team building-uri și deplasări de grup construite în jurul obiectivului și bugetului companiei.':'City break, тимбилдинги и групповые поездки с учетом целей и бюджета компании.','Program personalizat':'Индивидуальная программа','Opțiuni pentru grupuri mici și mari':'Варианты для малых и больших групп','Suport de la alegere până la revenire':'Поддержка от выбора до возвращения','Cere ofertă corporate':'Запросить корпоративное предложение','Din 2015':'С 2015 года','experiență în turism':'опыт в туризме','Despre AlviTravel':'Об AlviTravel','Călătorii fără griji, din 2015':'Путешествия без забот с 2015 года','AlviTravel este o agenție de turism din Chișinău care ajută clienții să aleagă vacanțe potrivite pentru bugetul și preferințele lor. Oferim consultanță rapidă, suport și recomandări clare înainte de plecare.':'AlviTravel — туристическое агентство в Кишинёве, которое помогает подобрать отдых по бюджету и предпочтениям. Мы предлагаем быструю консультацию, поддержку и понятные рекомендации перед поездкой.','Google rating':'Рейтинг Google','recenzii':'отзывов','activi din':'работаем с','Cere consultanță':'Получить консультацию',
    'Ce spun clienții':'Что говорят клиенты','Google: 5.0 ★ • 30 recenzii ↗':'Google: 5.0 ★ • 30 отзывов ↗','Google Review':'Отзыв Google','„Personal amabil, profesionist și atent la toate detaliile. Comunicarea a fost excelentă.”':'«Доброжелательный и профессиональный персонал, внимательный к деталям. Общение было отличным.»','„Vacanța a fost organizată impecabil, iar locația din Spania a fost incredibilă.”':'«Отдых был организован безупречно, а место в Испании было невероятным.»','„Cei mai buni când vine vorba de călătorii reușite. Suport pe tot parcursul traseului.”':'«Отличная организация поездок и поддержка на всём маршруте.»',
    'Rezervare / Cerere ofertă':'Бронирование / Запрос','Spune-ne ce vacanță îți dorești':'Расскажите, какой отдых вы хотите','Completează cererea aici. Nu te redirecționăm automat — după completare alegi dacă vrei să continui pe WhatsApp, prin apel sau prin email.':'Заполните заявку здесь. Мы не перенаправляем вас автоматически — после заполнения вы сами выбираете WhatsApp, звонок или email.','✓ Răspuns rapid':'✓ Быстрый ответ','✓ Recomandări după buget':'✓ Рекомендации по бюджету','✓ Fără obligația de a cumpăra':'✓ Без обязательства покупать','✓ Potrivit pentru cupluri, familii și grupuri':'✓ Для пар, семей и групп','Nume':'Имя','Telefon':'Телефон','Europa / altă destinație':'Европа / другое направление','Data plecării':'Дата выезда','Adulți':'Взрослые','Copii':'Дети','Buget aproximativ':'Примерный бюджет','Mesaj':'Сообщение','Continuă cererea':'Продолжить заявку','Nu vei fi redirecționat automat către o aplicație externă.':'Вы не будете автоматически перенаправлены во внешнее приложение.','(opțional)':'(необязательно)','Nu știi data exactă? Lasă câmpul liber.':'Не знаете точную дату? Оставьте поле пустым.','✓ Data plecării poate rămâne flexibilă':'✓ Дата выезда может быть гибкой','Confirm că am luat cunoștință de':'Подтверждаю, что ознакомился(лась) с','Politica de confidențialitate':'Политикой конфиденциальности','privind modul în care sunt folosite datele necesare soluționării cererii mele.':'о том, как используются данные, необходимые для обработки моего запроса.','Cererea este pregătită':'Заявка готова','Alege cum vrei să continui. Rămâi pe site până când selectezi una dintre opțiuni.':'Выберите, как продолжить. Вы останетесь на сайте, пока не выберете один из вариантов.','Sună 060 88 44 46':'Позвонить 060 88 44 46','Email':'Email','← Modifică cererea':'← Изменить заявку',
    'Strada Alexandru cel Bun 7, of. 410, MD-2001, Republica Moldova':'ул. Александру чел Бун 7, офис 410, MD-2001, Республика Молдова','Vezi pe hartă':'Посмотреть на карте','AlviTravel. Toate drepturile rezervate.':'AlviTravel. Все права защищены.','Confidențialitate':'Конфиденциальность','Cookies':'Cookies','Termeni':'Условия','Setări cookies':'Настройки cookies','Informații legale':'Правовая информация',
    'Limba site-ului':'Язык сайта','Sună AlviTravel':'Позвонить AlviTravel','Vezi recenziile AlviTravel pe Google Maps':'Посмотреть отзывы AlviTravel в Google Maps','Harta AlviTravel':'Карта AlviTravel','Numele tău':'Ваше имя','Hotel, regim de masă, oraș de plecare etc.':'Отель, питание, город выезда и т. д.'
  }
};

// Country and excursion pages load their curated dictionary before this script.
if(window.ALVI_DESTINATION_I18N){
  for(const language of ['en','ru']){
    Object.assign(pageTranslations[language]||{},window.ALVI_DESTINATION_I18N[language]||{});
  }
}
const originalText=new WeakMap();
const originalAttrs=new WeakMap();

function applyLanguage(langCode){
  const dict=pageTranslations[langCode]||{};
  document.documentElement.lang=langCode==='ro'?'ro-MD':langCode;

  const walker=document.createTreeWalker(document.body,NodeFilter.SHOW_TEXT,{
    acceptNode(node){
      if(!node.parentElement||['SCRIPT','STYLE'].includes(node.parentElement.tagName)) return NodeFilter.FILTER_REJECT;
      return node.nodeValue.trim()?NodeFilter.FILTER_ACCEPT:NodeFilter.FILTER_REJECT;
    }
  });
  let node;
  while((node=walker.nextNode())){
    if(!originalText.has(node)) originalText.set(node,node.nodeValue);
    const original=originalText.get(node);
    const key=original.trim();
    const translated=langCode==='ro'?key:(dict[key]||key);
    node.nodeValue=original.replace(key,translated);
  }

  document.querySelectorAll('[placeholder],[aria-label],[title],[alt]').forEach(el=>{
    if(!originalAttrs.has(el)) originalAttrs.set(el,{placeholder:el.getAttribute('placeholder'),aria:el.getAttribute('aria-label'),title:el.getAttribute('title'),alt:el.getAttribute('alt')});
    const orig=originalAttrs.get(el);
    if(orig.placeholder){
      const p=langCode==='ro'?orig.placeholder:(dict[orig.placeholder]||orig.placeholder);
      el.setAttribute('placeholder',p);
    }
    if(orig.aria){
      const a=langCode==='ro'?orig.aria:(dict[orig.aria]||orig.aria);
      el.setAttribute('aria-label',a);
    }
    if(orig.title){
      const t=langCode==='ro'?orig.title:(dict[orig.title]||orig.title);
      el.setAttribute('title',t);
    }
    if(orig.alt){
      const a=langCode==='ro'?orig.alt:(dict[orig.alt]||orig.alt);
      el.setAttribute('alt',a);
    }
  });

  try{localStorage.setItem('alvi_lang',langCode);}catch(_){} window.dispatchEvent(new CustomEvent('alvi-language-change',{detail:{lang:langCode}}));
}

const lang=document.getElementById('lang');
const savedLang=(()=>{try{return localStorage.getItem('alvi_lang')}catch(_){return null}})();
if(lang&&savedLang&&['ro','ru','en'].includes(savedLang)){lang.value=savedLang;requestAnimationFrame(()=>applyLanguage(savedLang));}
lang?.addEventListener('change',e=>applyLanguage(e.target.value));

function openGmailApp(event){
  if(event) event.preventDefault();
  trackEvent('email_click',{email:'alvitravel.agency@gmail.com'});
  const email='alvitravel.agency@gmail.com';
  const ua=navigator.userAgent||navigator.vendor||window.opera||'';
  if(/Android/i.test(ua)){
    window.location.href='intent://co?to='+encodeURIComponent(email)+'#Intent;scheme=googlegmail;package=com.google.android.gm;end';
    return false;
  }
  if(/iPhone|iPad|iPod/i.test(ua)){
    window.location.href='googlegmail://co?to='+encodeURIComponent(email);
    setTimeout(()=>{window.location.href='mailto:'+email;},1200);
    return false;
  }
  window.location.href='mailto:'+email;
  return false;
}

function ensureLegalLinks(){
  document.querySelectorAll('footer .footer-inner').forEach(footer=>{
    if(footer.querySelector('.legal-links')) return;
    const navEl=document.createElement('nav');
    navEl.className='legal-links';
    navEl.setAttribute('aria-label','Informații legale');
    navEl.innerHTML='<a href="/confidentialitate.html">Confidențialitate</a><a href="/cookies.html">Cookies</a><a href="/termeni.html">Termeni</a><button type="button" class="legal-cookie-btn">Setări cookies</button>';
    footer.appendChild(navEl);
    if(typeof applyLanguage==='function') applyLanguage(document.getElementById('lang')?.value||'ro');
    navEl.querySelector('.legal-cookie-btn')?.addEventListener('click',()=>window.AlviCookieConsent?.reset());
  });
}

function improveFormAccessibility(){
  const map=[
    ['qDestination','Destinație'],['qTransport','Transport'],['qDate','Data plecării'],['qPeople','Număr persoane'],['qBudget','Buget'],
    ['name','Nume'],['phone','Telefon'],['destination','Destinație'],['date','Data plecării'],
    ['adults','Adulți'],['children','Copii'],['budget','Buget aproximativ'],['message','Mesaj']
  ];
  map.forEach(([id,labelText])=>{
    const el=document.getElementById(id);
    if(!el) return;
    const label=el.closest('.field')?.querySelector('label');
    if(label) label.setAttribute('for',id);
    if(!el.getAttribute('name')) el.setAttribute('name',id);
    if(!el.getAttribute('aria-label')) el.setAttribute('aria-label',labelText);
  });
  document.getElementById('name')?.setAttribute('autocomplete','name');
  document.getElementById('phone')?.setAttribute('autocomplete','tel');
}

if(document.readyState==='loading'){
  document.addEventListener('DOMContentLoaded',()=>{ensureLegalLinks();improveFormAccessibility();},{once:true});
}else{
  ensureLegalLinks();
  improveFormAccessibility();
}


/* The Crisp SDK loads only after explicit visitor interaction.
   Wait for SDK readiness before opening the actual chat frame. */
window.$crisp=window.$crisp||[];
window.$crisp.push(['safe',true]);
function loadCrispChat(){
  const websiteId=String(window.ALVI_CRISP_WEBSITE_ID||'ec025d45-6979-45ea-a41c-969bfe7d6007').trim();
  if(!websiteId)return false;
  if(window.__alviCrispLoaded)return true;
  window.__alviCrispLoaded=true;
  window.CRISP_WEBSITE_ID=websiteId;
  const existingReadyTrigger=window.CRISP_READY_TRIGGER;
  window.CRISP_READY_TRIGGER=function(){
    window.__alviCrispReady=true;
    if(typeof existingReadyTrigger==='function'){
      try{existingReadyTrigger()}catch(e){console.warn('Crisp ready listener failed',e)}
    }
    if(window.__alviUserOpenedChat){
      window.$crisp.push(['do','chat:show']);
      window.$crisp.push(['do','chat:open']);
    }else{
      window.$crisp.push(['do','chat:hide']);
    }
  };
  const script=document.createElement('script');
  script.src='https://client.crisp.chat/l.js';
  script.async=true;
  // The official Crisp snippet does not set crossOrigin: Safari can reject
  // third-party scripts when a CORS-only fetch is unnecessarily required.
  script.onerror=()=>{
    window.__alviCrispLoadFailed=true;
    window.__alviCrispLoaded=false;
    window.__alviUserOpenedChat=false;
    document.body.classList.remove('alvi-crisp-open');
    document.getElementById('contactHubChat')?.removeAttribute('aria-busy');
    const label=document.querySelector('#contactHubChat .standalone-chat-label');
    if(label)label.textContent='Chat indisponibil';
  };
  document.head.appendChild(script);
  return true;
}

/* Expandable contact hub */
const contactHub=document.getElementById('contactHub');
const contactHubToggle=document.getElementById('contactHubToggle');
const contactHubMenu=document.getElementById('contactHubMenu');

function setContactHub(open){
  if(!contactHub||!contactHubToggle||!contactHubMenu) return;
  contactHub.classList.toggle('is-open',open);
  contactHubToggle.setAttribute('aria-expanded',String(open));
  contactHubToggle.setAttribute('aria-label',open?'Închide opțiunile de contact':'Deschide opțiunile de contact');
  contactHubMenu.setAttribute('aria-hidden',String(!open));
  if(open) contactHub.querySelector('.contact-hub-badge')?.classList.add('is-hidden');
}
contactHubToggle?.addEventListener('click',()=>setContactHub(!contactHub?.classList.contains('is-open')));
/* Keep controls separate from the Crisp panel while it is open. */
window.$crisp.push(['on','chat:opened',()=>{
  setContactHub(false);
  const button=document.getElementById('contactHubChat');
  button?.removeAttribute('aria-busy');
  const label=button?.querySelector('.standalone-chat-label');
  if(label)label.textContent='Chat online';
  if(window.__alviUserOpenedChat)document.body.classList.add('alvi-crisp-open');
  else {
    window.$crisp.push(['do','chat:close']);
    window.$crisp.push(['do','chat:hide']);
  }
}]);
window.$crisp.push(['on','chat:closed',()=>{
  window.__alviUserOpenedChat=false;
  document.body.classList.remove('alvi-crisp-open');
  document.getElementById('contactHubChat')?.removeAttribute('aria-busy');
  window.$crisp.push(['do','chat:hide']);
}]);
document.getElementById('contactHubChat')?.addEventListener('click',()=>{
  setContactHub(false);
  if(window.__alviCrispLoadFailed){
    window.open('https://wa.me/37368004449','_blank','noopener');
    return;
  }
  // A first click starts Crisp loading; open again when CRISP_READY_TRIGGER fires.
  window.__alviUserOpenedChat=true;
  document.body.classList.add('alvi-crisp-open');
  document.getElementById('contactHubChat')?.setAttribute('aria-busy','true');
  if(!loadCrispChat()){
    document.body.classList.remove('alvi-crisp-open');
    document.getElementById('contactHubChat')?.removeAttribute('aria-busy');
    window.open('https://wa.me/37368004449','_blank','noopener');
    return;
  }
  // Supported by Crisp's queue before initialization and after it is ready.
  window.$crisp.push(['do','chat:show']);
  window.$crisp.push(['do','chat:open']);
});
// Failsafe dismiss control even if the third-party chat iframe renders blank.
(function(){
  const button=document.createElement('button');
  button.type='button';
  button.id='alviCrispDismiss';
  button.className='alvi-crisp-dismiss';
  button.setAttribute('aria-label','Închide chatul');
  button.textContent='×';
  button.addEventListener('click',()=>{
    window.$crisp.push(['do','chat:close']);
    window.$crisp.push(['do','chat:hide']);
    document.body.classList.remove('alvi-crisp-open');
    window.__alviUserOpenedChat=false;
  });
  document.body.appendChild(button);
})();
document.addEventListener('keydown',event=>{
  if(event.key==='Escape'&&document.body.classList.contains('alvi-crisp-open')){
    window.$crisp.push(['do','chat:close']);
    window.$crisp.push(['do','chat:hide']);
    document.body.classList.remove('alvi-crisp-open');
    document.getElementById('contactHubChat')?.focus();
  }
});
contactHub?.querySelectorAll('a').forEach(a=>a.addEventListener('click',()=>setContactHub(false)));
document.addEventListener('click',e=>{
  if(!contactHub?.classList.contains('is-open')) return;
  if(contactHub.contains(e.target)) return;
  setContactHub(false);
});
document.addEventListener('keydown',e=>{
  if(e.key==='Escape'&&contactHub?.classList.contains('is-open')){
    setContactHub(false);
    contactHubToggle?.focus();
  }
});


/* Mobile contact hub enforcement */
function enforceMobileContactHub(){
  const wa=document.querySelector('.floating-wa');
  if(wa) wa.style.setProperty('display','none','important');

  const cleanLegacyCrispExtras=()=>{
    const badge=document.querySelector('.alvi-chat-badge');
    if(badge) badge.style.setProperty('display','none','important');
    const nudge=document.querySelector('.alvi-chat-nudge');
    if(nudge) nudge.style.setProperty('display','none','important');
  };
  cleanLegacyCrispExtras();
  const mo=new MutationObserver(cleanLegacyCrispExtras);
  mo.observe(document.documentElement,{subtree:true,childList:true});
  setTimeout(()=>mo.disconnect(),15000);
}
if(document.readyState==='loading'){
  document.addEventListener('DOMContentLoaded',enforceMobileContactHub,{once:true});
}else{
  enforceMobileContactHub();
}





/* Cross-platform destination pickers: real flag images on Windows, macOS and mobile */
const ALVI_DESTINATION_FLAGS={
  'Turcia':'tr','Grecia':'gr','Egipt':'eg','Bulgaria':'bg','Muntenegru':'me',
  'România':'ro','Spania':'es','Italia':'it','Franța':'fr'
};

function initDestinationPicker(selectId){
  const select=document.getElementById(selectId);
  if(!select||select.dataset.customReady==='1') return;
  select.dataset.customReady='1';

  const wrap=document.createElement('div');
  wrap.className='alvi-destination-picker';

  const button=document.createElement('button');
  button.type='button';
  button.className='alvi-destination-trigger';
  button.setAttribute('aria-haspopup','listbox');
  button.setAttribute('aria-expanded','false');

  const menu=document.createElement('div');
  menu.className='alvi-destination-menu';
  menu.setAttribute('role','listbox');
  menu.hidden=true;

  const iconHtml=value=>{
    const code=ALVI_DESTINATION_FLAGS[value];
    if(code) return '<img src="https://flagcdn.com/w40/'+code+'.png" alt="" width="24" height="18">';
    if(value==='Excursie') return '<span class="alvi-destination-generic">🚌</span>';
    if(value==='Nu sunt sigur') return '<span class="alvi-destination-generic">?</span>';
    return '<span class="alvi-destination-generic">✦</span>';
  };

  const renderTrigger=()=>{
    button.innerHTML=iconHtml(select.value)+
      '<span class="alvi-destination-value">'+select.options[select.selectedIndex]?.textContent+'</span>'+
      '<span class="alvi-destination-chevron" aria-hidden="true">⌄</span>';
  };

  [...select.options].forEach(option=>{
    const item=document.createElement('button');
    item.type='button';
    item.className='alvi-destination-option';
    item.dataset.value=option.value;
    item.setAttribute('role','option');
    item.innerHTML=iconHtml(option.value)+'<span>'+option.textContent+'</span>';
    item.addEventListener('click',()=>{
      select.value=option.value;
      select.dispatchEvent(new Event('change',{bubbles:true}));
      renderTrigger();
      menu.hidden=true;
      button.setAttribute('aria-expanded','false');
      button.focus();
    });
    menu.appendChild(item);
  });

  button.addEventListener('click',()=>{
    const opening=menu.hidden;
    document.querySelectorAll('.alvi-destination-menu').forEach(m=>{if(m!==menu)m.hidden=true;});
    menu.hidden=!opening;
    button.setAttribute('aria-expanded',String(opening));
  });
  document.addEventListener('click',e=>{
    if(wrap.contains(e.target)) return;
    menu.hidden=true;
    button.setAttribute('aria-expanded','false');
  });
  button.addEventListener('keydown',e=>{
    if(e.key==='Escape'){
      menu.hidden=true;
      button.setAttribute('aria-expanded','false');
    }
  });
  select.addEventListener('change',renderTrigger);

  select.classList.add('alvi-native-select-hidden');
  select.insertAdjacentElement('afterend',wrap);
  wrap.append(button,menu);
  renderTrigger();
}

/* Cross-platform date field: Romanian visual format regardless of Windows/browser locale */
function initRomanianDateField(inputId){
  const native=document.getElementById(inputId);
  if(!native||native.dataset.roDateReady==='1') return;
  native.dataset.roDateReady='1';

  const wrap=document.createElement('div');
  wrap.className='alvi-date-field';

  const display=document.createElement('input');
  display.type='text';
  display.className='alvi-date-display';
  display.inputMode='numeric';
  display.autocomplete='off';
  display.placeholder='ZZ.LL.AAAA';
  display.setAttribute('aria-label','Data plecării, format zi.lună.an');

  const pickerButton=document.createElement('button');
  pickerButton.type='button';
  pickerButton.className='alvi-date-picker-button';
  pickerButton.setAttribute('aria-label','Alege data din calendar');
  pickerButton.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 2v3M17 2v3M4 9h16M5 4h14a2 2 0 0 1 2 2v13a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2Z"/></svg>';

  const popup=document.createElement('div');
  popup.className='alvi-calendar-popup';
  popup.hidden=true;

  const isoToRo=iso=>{
    const m=/^(\d{4})-(\d{2})-(\d{2})$/.exec(iso||'');
    return m?m[3]+'.'+m[2]+'.'+m[1]:'';
  };
  const roToIso=value=>{
    const clean=(value||'').trim();
    const m=/^(\d{1,2})[.\/\-](\d{1,2})[.\/\-](\d{4})$/.exec(clean);
    if(!m) return '';
    const d=Number(m[1]),mo=Number(m[2]),y=Number(m[3]);
    const dt=new Date(y,mo-1,d);
    if(dt.getFullYear()!==y||dt.getMonth()!==mo-1||dt.getDate()!==d) return '';
    return String(y).padStart(4,'0')+'-'+String(mo).padStart(2,'0')+'-'+String(d).padStart(2,'0');
  };

  const monthNames=['Ianuarie','Februarie','Martie','Aprilie','Mai','Iunie','Iulie','August','Septembrie','Octombrie','Noiembrie','Decembrie'];
  const weekDays=['Lu','Ma','Mi','Jo','Vi','Sâ','Du'];
  const today=new Date(); today.setHours(0,0,0,0);

  let viewDate=native.value?new Date(native.value+'T00:00:00'):new Date();
  viewDate=new Date(viewDate.getFullYear(),viewDate.getMonth(),1);

  const renderCalendar=()=>{
    popup.innerHTML='';
    const header=document.createElement('div');
    header.className='alvi-calendar-header';

    const prev=document.createElement('button');
    prev.type='button';
    prev.className='alvi-calendar-nav';
    prev.setAttribute('aria-label','Luna precedentă');
    prev.textContent='‹';

    const title=document.createElement('div');
    title.className='alvi-calendar-title';
    title.textContent=monthNames[viewDate.getMonth()]+' '+viewDate.getFullYear();

    const next=document.createElement('button');
    next.type='button';
    next.className='alvi-calendar-nav';
    next.setAttribute('aria-label','Luna următoare');
    next.textContent='›';

    prev.addEventListener('click',()=>{viewDate=new Date(viewDate.getFullYear(),viewDate.getMonth()-1,1);renderCalendar();});
    next.addEventListener('click',()=>{viewDate=new Date(viewDate.getFullYear(),viewDate.getMonth()+1,1);renderCalendar();});
    header.append(prev,title,next);

    const weekdays=document.createElement('div');
    weekdays.className='alvi-calendar-weekdays';
    weekDays.forEach(w=>{
      const el=document.createElement('span');
      el.textContent=w;
      weekdays.appendChild(el);
    });

    const grid=document.createElement('div');
    grid.className='alvi-calendar-grid';
    const y=viewDate.getFullYear(), m=viewDate.getMonth();
    const first=new Date(y,m,1);
    const offset=(first.getDay()+6)%7;
    const days=new Date(y,m+1,0).getDate();
    const prevDays=new Date(y,m,0).getDate();

    for(let i=0;i<42;i++){
      let dayNum, cellMonth=m, cellYear=y, muted=false;
      if(i<offset){
        dayNum=prevDays-offset+i+1;
        cellMonth=m-1; muted=true;
      }else if(i>=offset+days){
        dayNum=i-(offset+days)+1;
        cellMonth=m+1; muted=true;
      }else{
        dayNum=i-offset+1;
      }
      const date=new Date(cellYear,cellMonth,dayNum);
      const btn=document.createElement('button');
      btn.type='button';
      btn.className='alvi-calendar-day';
      if(muted) btn.classList.add('is-muted');
      if(date.getTime()===today.getTime()) btn.classList.add('is-today');

      const iso=date.getFullYear()+'-'+String(date.getMonth()+1).padStart(2,'0')+'-'+String(date.getDate()).padStart(2,'0');
      if(native.value===iso) btn.classList.add('is-selected');

      btn.textContent=String(dayNum);
      btn.addEventListener('click',()=>{
        native.value=iso;
        display.value=isoToRo(iso);
        display.setCustomValidity('');
        native.dispatchEvent(new Event('change',{bubbles:true}));
        popup.hidden=true;
        pickerButton.setAttribute('aria-expanded','false');
      });
      grid.appendChild(btn);
    }

    const footer=document.createElement('div');
    footer.className='alvi-calendar-footer';
    const todayBtn=document.createElement('button');
    todayBtn.type='button';
    todayBtn.className='alvi-calendar-today';
    todayBtn.textContent='Astăzi';
    todayBtn.addEventListener('click',()=>{
      const iso=today.getFullYear()+'-'+String(today.getMonth()+1).padStart(2,'0')+'-'+String(today.getDate()).padStart(2,'0');
      native.value=iso;
      display.value=isoToRo(iso);
      native.dispatchEvent(new Event('change',{bubbles:true}));
      popup.hidden=true;
      pickerButton.setAttribute('aria-expanded','false');
    });

    const clearBtn=document.createElement('button');
    clearBtn.type='button';
    clearBtn.className='alvi-calendar-clear';
    clearBtn.textContent='Șterge';
    clearBtn.addEventListener('click',()=>{
      native.value='';
      display.value='';
      native.dispatchEvent(new Event('change',{bubbles:true}));
      popup.hidden=true;
      pickerButton.setAttribute('aria-expanded','false');
    });
    footer.append(todayBtn,clearBtn);

    popup.append(header,weekdays,grid,footer);
  };

  const syncFromNative=()=>{ display.value=isoToRo(native.value); };
  const syncFromDisplay=()=>{
    if(!display.value.trim()){
      native.value='';
      display.setCustomValidity('');
      native.dispatchEvent(new Event('change',{bubbles:true}));
      return;
    }
    const iso=roToIso(display.value);
    if(!iso){
      display.setCustomValidity('Folosește formatul ZZ.LL.AAAA');
      display.reportValidity();
      return;
    }
    display.setCustomValidity('');
    native.value=iso;
    display.value=isoToRo(iso);
    native.dispatchEvent(new Event('change',{bubbles:true}));
    viewDate=new Date(iso+'T00:00:00');
    viewDate=new Date(viewDate.getFullYear(),viewDate.getMonth(),1);
  };

  display.addEventListener('input',()=>{
    let v=display.value.replace(/[^0-9]/g,'').slice(0,8);
    if(v.length>4) v=v.slice(0,2)+'.'+v.slice(2,4)+'.'+v.slice(4);
    else if(v.length>2) v=v.slice(0,2)+'.'+v.slice(2);
    display.value=v;
    display.setCustomValidity('');
  });
  display.addEventListener('blur',syncFromDisplay);
  native.addEventListener('change',syncFromNative);

  const toggleCalendar=()=>{
    const opening=popup.hidden;
    document.querySelectorAll('.alvi-calendar-popup').forEach(p=>{if(p!==popup)p.hidden=true;});
    if(opening){
      if(native.value){
        const d=new Date(native.value+'T00:00:00');
        viewDate=new Date(d.getFullYear(),d.getMonth(),1);
      }else{
        viewDate=new Date(today.getFullYear(),today.getMonth(),1);
      }
      renderCalendar();
    }
    popup.hidden=!opening;
    pickerButton.setAttribute('aria-expanded',String(opening));
  };
  pickerButton.addEventListener('click',toggleCalendar);
  display.addEventListener('focus',()=>{ if(popup.hidden) toggleCalendar(); });

  document.addEventListener('click',e=>{
    if(wrap.contains(e.target)) return;
    popup.hidden=true;
    pickerButton.setAttribute('aria-expanded','false');
  });
  document.addEventListener('keydown',e=>{
    if(e.key==='Escape'&&!popup.hidden){
      popup.hidden=true;
      pickerButton.setAttribute('aria-expanded','false');
      pickerButton.focus();
    }
  });

  native.classList.add('alvi-native-date-hidden');
  native.insertAdjacentElement('afterend',wrap);
  wrap.append(display,pickerButton,popup);
  syncFromNative();
}

function initCrossPlatformFormControls(){
  initDestinationPicker('qDestination');
  initDestinationPicker('destination');
  initRomanianDateField('qDate');
  initRomanianDateField('date');
}
if(document.readyState==='loading'){
  document.addEventListener('DOMContentLoaded',initCrossPlatformFormControls,{once:true});
}else{
  initCrossPlatformFormControls();
}

/* Google reviews snapshot from AlviTravel Business Profile — 32 reviews, fetched 2026-10-11 */
const ALVI_GOOGLE_REVIEWS=[
  {
    "name": "Marius",
    "text": "Am fost în Turcia, Belek, prin AlviTravel și sincer totul a mers fără stres. Ne-au ajutat să alegem hotelul după buget…",
    "rating": 5
  },
  {
    "name": "vlada Mirza",
    "text": "",
    "rating": 5
  },
  {
    "name": "Laurențiu",
    "text": "Sunt foarte mulțumit că am avut ocazia de a călători cu așa minunată agenție, s-au meritat toți banii investiți 😍❤️",
    "rating": 5
  },
  {
    "name": "Melinda Țurcanu",
    "text": "",
    "rating": 5
  },
  {
    "name": "Marilena",
    "text": "Am fost în Cipru prin AlviTravel și am avut o experiență foarte frumoasă! Totul a fost organizat foarte bine, de la…",
    "rating": 5
  },
  {
    "name": "Natalia Fală",
    "text": "Am avut cea mai frumoasă vacanță împreună cu prietenii datorită echipei AlviTravel !!",
    "rating": 5
  },
  {
    "name": "Александра Гюмюшлю",
    "text": "",
    "rating": 5
  },
  {
    "name": "Кристина Машнев",
    "text": "",
    "rating": 5
  },
  {
    "name": "Alex anihcrut",
    "text": "Am avut o vacanță minunată în Kemer, Turcia, datorită echipei AlviTravel! Totul a fost bine organizat și ne-am simțit…",
    "rating": 5
  },
  {
    "name": "Oleg Sleahta",
    "text": "",
    "rating": 5
  },
  {
    "name": "Alvian Turcanu",
    "text": "",
    "rating": 5
  },
  {
    "name": "Alik Tural",
    "text": "Sincer am ramas foarte încântat de serviciile oferite de agenție, am avut parte de o experiență faină pe insula Creta, totul a fost extraordinar de frumos, recomand cu tot sufletul 🤍",
    "rating": 5
  },
  {
    "name": "Burdujan Dan",
    "text": "AlviTravel a dat dovadă de profesionalism și excelență prin serviciile oferite. O experiență plăcută, bine organizată și de calitate. Recomand cu încredere!",
    "rating": 5
  },
  {
    "name": "Vlad Serbuşco",
    "text": "O experiență foarte plăcută cu AlviTravel! Personal amabil, profesionist și atent la toate detaliile. Am primit toate…",
    "rating": 5
  },
  {
    "name": "Oleg Musteata",
    "text": "Vacanța a fost organizată impecabil , și locația din Spania ( tossa de mar) a fost incredibilă , marea și plaja erau curate și drumul a decurs fără nici un impediment. Recomand cu drag .",
    "rating": 5
  },
  {
    "name": "Иван Акулов",
    "text": "Это редкость в Кишинёве- найти такое агенство, где тебе помогут бодобрать отдых твоей мечты, учитыаая все твои запросы! И что не мало важно, на любой адекватный бюджет! Прекрасное агенство! Выбираю только их!",
    "rating": 5
  },
  {
    "name": "Calin Ciugureanu",
    "text": "Cei mai buni când vine vorba de călătorii reușite! Comunicare excelentă, suport pe tot parcursul traseului și oferte excelente. Recomand AlviTravel din tot sufletul!",
    "rating": 5
  },
  {
    "name": "Varvara Gorshenina",
    "text": "A huge thank you to AlviTravel for a wonderful vacation! I booked a tour with them and was…",
    "rating": 5
  },
  {
    "name": "Carnauh Maxim",
    "text": "",
    "rating": 5
  },
  {
    "name": "Tverdun Gabriela",
    "text": "Recomand cu mare drag AlviTravel! Am avut o experiență foarte plăcută, de la prima discuție și până la finalul…",
    "rating": 5
  },
  {
    "name": "Bogdan Tenu",
    "text": "Cea mai bună agenție de turism! Echipa de la AlviTravel ne-a oferit o consultanță excelentă și ne-a ajutat să găsesc…",
    "rating": 5
  },
  {
    "name": "Grosu Vladislav",
    "text": "",
    "rating": 5
  },
  {
    "name": "Даниил Поян (Moterinl)",
    "text": "Остались очень довольны поездкой! Организация была на отличном уровне: всё прошло комфортно, без лишних проблем и…",
    "rating": 5
  },
  {
    "name": "Marin Toderica",
    "text": "Mulțumesc Alvitravel pentru o vacanță excepțională. Au fost luate în calcul toate dorințele mele și mi s-a organizat o odihnă anume cum mi-am dorit. Recomand!!!!",
    "rating": 5
  },
  {
    "name": "Artemie Rohin",
    "text": "Sunt foarte mulțumit de experiența la această agenție. Profesionalismul și amabilitatea angajaților sunt la un nivel…",
    "rating": 5
  },
  {
    "name": "Maria Botezatu",
    "text": "Servicii excelente si organizare impecabila! O experienta de nota 10!",
    "rating": 5
  },
  {
    "name": "AlexHGT7",
    "text": "O experiență foarte plăcută cu AlviTravel! Servicii de calitate, comunicare bună și multă atenție la detalii. Recomand cu încredere! ✈️🌴",
    "rating": 5
  },
  {
    "name": "ICE VENTURa",
    "text": "Am petrecut un EuroTour fascinant împreună cu AlviTravel , totul a fost la nivel , transportul comod cu climatizare, alimentație bună si ghid minunat!",
    "rating": 5
  },
  {
    "name": "Cris",
    "text": "",
    "rating": 5
  },
  {
    "name": "Aaron Sareth",
    "text": "Am fost în Budapesta și Slovenia cu echipa AlviTravel. Fiecare etapă a călătoriei a fost foarte clară, dar chiar dacă apăreau întrebări, fetele de la asistență mereu erau la legătură. Recomand din toată inima!",
    "rating": 5
  },
  {
    "name": "Sebastian Sîrbu",
    "text": "Experienţa mea în Spania și pe Coasta de Azur a fost nemaipomenit de plăcută. Agenția a demonstrat un profesionalism…",
    "rating": 5
  },
  {
    "name": "Carnauh Daniil",
    "text": "Experiența mea cu Alvitravel pentru vacanța din Turcia a fost pur și simplu excelentă! Echipa s-a ocupat de absolut tot…",
    "rating": 5
  }
];

function renderGoogleReviewsMarquee(){
  const track=document.getElementById('reviewsTrack');
  if(!track||track.dataset.ready==='1') return;
  track.dataset.ready='1';
  const makeSet=(hidden=false)=>{
    const set=document.createElement('div');
    set.className='reviews-set';
    if(hidden) set.setAttribute('aria-hidden','true');
    ALVI_GOOGLE_REVIEWS.forEach(review=>{
      const card=document.createElement('article');
      card.className='review-card';
      const stars=document.createElement('div');
      stars.className='stars';
      stars.textContent='★★★★★';
      card.appendChild(stars);
      if(review.text){
        const p=document.createElement('p');
        p.textContent='„'+review.text+'”';
        card.appendChild(p);
      }else{
        const p=document.createElement('p');
        p.className='review-no-text';
        p.textContent='Recenzie de 5 stele';
        card.appendChild(p);
      }
      const strong=document.createElement('strong');
      strong.textContent=review.name;
      const meta=document.createElement('div');
      meta.className='review-meta';
      meta.textContent='Google Review';
      card.append(strong,meta);
      set.appendChild(card);
    });
    return set;
  };
  track.append(makeSet(false),makeSet(true));
}
if(document.readyState==='loading'){
  document.addEventListener('DOMContentLoaded',renderGoogleReviewsMarquee,{once:true});
}else{
  renderGoogleReviewsMarquee();
}


/* Photo credits remain available on every page using the shared footer. */
(function(){
 const footer=document.querySelector('footer');
 if(!footer||footer.querySelector('.photo-credit-link'))return;
 const target=footer.querySelector('.footer-seo-links')||footer.querySelector('.footer-inner')||footer;
 const link=document.createElement('a');
 link.href='/credite-foto.html';link.className='photo-credit-link';
 link.textContent='Credite fotografii';link.setAttribute('aria-label','Credite și licențe pentru fotografii');
 target.appendChild(link);
})();

/* Prevent accidental departure dates in the past; keep date optional. */
(function(){
 const today=new Date(), year=today.getFullYear(),month=String(today.getMonth()+1).padStart(2,'0'),day=String(today.getDate()).padStart(2,'0');
 const minDate=year+'-'+month+'-'+day;
 for(const id of ['qDate','date']){const el=document.getElementById(id);if(el&&el.type==='date')el.min=minDate;}
})();

/* Lazy-load destination card background photos after they approach viewport. */
(function(){
  const cards=[...document.querySelectorAll('#destinations .destination-card[data-alvi-bg-url]')];
  if(!cards.length)return;
  const load=el=>{
    const url=el.getAttribute('data-alvi-bg-url');
    if(!url)return;
    // URLs are site-authored static paths, never built from user input.
    el.style.backgroundImage='url("'+url.replace(/["\\]/g,'')+'")';
    el.removeAttribute('data-alvi-bg-url');
  };
  if(!('IntersectionObserver' in window)){cards.forEach(load);return}
  const observer=new IntersectionObserver((entries)=>{
    entries.forEach(entry=>{if(entry.isIntersecting){load(entry.target);observer.unobserve(entry.target)}});
  },{rootMargin:'400px 0px',threshold:0});
  cards.forEach(card=>observer.observe(card));
})();
