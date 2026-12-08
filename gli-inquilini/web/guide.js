const trigger=document.querySelector('[data-guide]')
const guide=document.createElement('dialog')
guide.className='quick-guide'
guide.setAttribute('aria-labelledby','guide-title')
guide.innerHTML=`
 <div class="guide-heading"><h2 id="guide-title">Come iniziare</h2><button type="button" class="guide-close" aria-label="Chiudi guida">Chiudi</button></div>
 <ol>
  <li><strong>Sul PC</strong> apri «Avvia gioco.cmd». Collegate i due telefoni alla stessa rete del PC e inquadrate il QR.</li>
  <li><strong>Sul primo telefono</strong> scegli «Gli inquilini» e tocca «Gioca». Seleziona la durata, premi «Crea stanza» e condividi il codice di sei cifre.</li>
  <li><strong>Sul secondo telefono</strong> tocca «Entra con codice» nella home. Inserisci le sei cifre e premi «Entra».</li>
  <li><strong>Per iniziare</strong> ruotate i telefoni in orizzontale e toccate entrambi «Sono pronto». Il pollice sinistro controlla il movimento, il destro la visuale.</li>
 </ol>`
document.body.append(guide)
trigger.setAttribute('aria-haspopup','dialog')
trigger.addEventListener('click',()=>guide.showModal())
guide.querySelector('button').addEventListener('click',()=>guide.close())
