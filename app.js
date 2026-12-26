/* Clima no Preço Certo */

const CONFIG = {
  preco: window.OFERTA.preco,
  precoDe: window.OFERTA.precoDe,       // preço "de" (ancoragem); o % OFF sai daqui
  checkoutUrl: window.OFERTA.checkout,
};

// Depoimentos: SÓ print real. Vazio = a tela de depoimento e a seção da página somem sozinhas.
// Só adicionar arquivo e nome quando houver print real autorizado pelo dono.
const DEPOIMENTOS_TELA = []; // 2 prints lado a lado na tela do quiz
const DEPOIMENTOS = [];      // grade de 2 colunas na página de vendas

const IMG_V = "?v=2";
const img = (src, attrs = "") => `<img src="${src}${IMG_V}" ${attrs}>`;

const state = { step: 0, answers: {} };

/* ---------- Diagnóstico ----------
   Frases montadas a partir das respostas. As chaves são os textos exatos das opções. */

const DIAG = {
  "como-orca": {
    "Faço de cabeça mesmo": "Você calcula de cabeça, e é aí que o suporte, o dreno e os metros extras de cobre somem da conta.",
    "Uso calculadora": "A calculadora soma, mas não lembra de tudo o que entra num split, como linha frigorígena, suporte e deslocamento.",
    "Anoto no caderno, item por item": "No caderno o orçamento toma a sua noite e chega sem padrão pro cliente.",
    "Não sei calcular direito": "Sem um cálculo certo, você corre o risco de cobrar menos do que gasta na tubulação e no deslocamento."
  },
  "base-mao-de-obra": {
    "No que costumo cobrar por um serviço parecido": "Sua mão de obra está presa ao que você sempre cobrou, mesmo quando o acesso à condensadora dá mais trabalho.",
    "No preço que vejo outros instaladores cobrando": "Copiar o preço de outro instalador ignora o seu material, a distância entre as unidades e o seu tempo.",
    "No tempo de deslocamento e instalação que vai dar": "Você pensa no tempo de montagem, mas isso não aparece pro cliente no orçamento.",
    "Num valor por capacidade do aparelho que já tenho definido": "Você já tem um valor por faixa de BTU, mas falta mostrar isso de forma profissional.",
    "Ainda fico sem saber qual valor passar": "Sem um valor definido, cada orçamento vira um chute."
  },
  "reacao-preco": {
    "Ele pede desconto e eu acabo baixando o valor": "Quando o cliente não vê o detalhe, ele pede desconto e você acaba cedendo.",
    "Ele diz que achou mais barato e eu tenho dificuldade para explicar o valor": "Sem o orçamento detalhado, o cliente não vê a diferença entre uma instalação básica e outra com suporte e tubulação extra.",
    "Fico com receio de cobrar mais e perder o serviço": "O medo de perder o cliente está segurando o seu preço pra baixo.",
    "Recebe o preço, mas depois some": "Preço solto no WhatsApp não passa confiança, e o cliente some.",
    "Geralmente ele aceita, mas quero apresentar o orçamento de forma mais profissional": "Seu cliente já confia em você. Com um orçamento profissional, dá pra cobrar o valor justo."
  }
};

// nível de risco a partir de "já cobrou pouco?" (nunca dá baixo)
const RISCO = {
  "Sim, já aconteceu várias vezes": { nivel: "Alto", pct: 88 },
  "Sim, principalmente quando precisei de mais cobre ou de um ajudante": { nivel: "Alto", pct: 81 },
  "Às vezes fico na dúvida se o que cobrei compensou": { nivel: "Médio", pct: 64 },
  "Ainda não aconteceu comigo, mas quero evitar": { nivel: "Moderado", pct: 47 },
};

const TEMPO = {
  "Uns 30 minutos": "Hoje você gasta uns 30 minutos por orçamento. O app já traz os itens do serviço para você revisar.",
  "Mais de 1 hora": "Hoje você gasta mais de 1 hora por orçamento. O app já traz os itens do serviço para você revisar.",
  "Mais de 1 dia": "Hoje o seu orçamento leva mais de 1 dia pra chegar no cliente. Com o app, sai na hora.",
  "Às vezes nem faço orçamento": "Hoje tem serviço que fica sem orçamento. Com o app, você responde todo mundo em poucos passos.",
};

/* ---------- Toque confiável no celular ----------
   No iPhone o primeiro toque às vezes vira só "hover". O toque dispara no
   pointerup (se o dedo não arrastou) e o click continua valendo pro mouse. */

function onTap(el, fn) {
  let id = null, sx = 0, sy = 0, lastTap = 0;
  el.addEventListener("pointerdown", (e) => {
    if (e.pointerType === "mouse") return;
    id = e.pointerId; sx = e.clientX; sy = e.clientY;
  }, { passive: true });
  el.addEventListener("pointercancel", () => { id = null; });
  el.addEventListener("pointerup", (e) => {
    if (e.pointerType === "mouse" || e.pointerId !== id) return;
    id = null;
    if (Math.hypot(e.clientX - sx, e.clientY - sy) > 10) return;
    lastTap = Date.now();
    fn(e);
  });
  el.addEventListener("click", (e) => {
    if (Date.now() - lastTap < 700) { e.preventDefault(); return; }
    fn(e);
  });
}

// .is-in quando o elemento entra na tela (uma vez só)
function revealOnScroll(nodes) {
  if (!("IntersectionObserver" in window)) { nodes.forEach((n) => n.classList.add("is-in")); return () => {}; }
  const io = new IntersectionObserver((entries) => {
    entries.forEach((e) => { if (e.isIntersecting) { e.target.classList.add("is-in"); io.unobserve(e.target); } });
  }, { threshold: 0, rootMargin: "0px 0px -12% 0px" });
  nodes.forEach((n) => io.observe(n));
  return () => io.disconnect();
}

function seqReveal(root) {
  root.classList.add("seq");
  const passos = [];
  [...root.children].filter((b) => !b.matches(".q__top, .pv__bar")).forEach((b) => {
    passos.push(b);
    b.querySelectorAll("li, .perk, .faq__item, .proofs__item, .vs__col").forEach((e) => { if (!e.closest(".shot, .story")) passos.push(e); });
  });
  passos.forEach((e) => e.classList.add("sq"));
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches || !("IntersectionObserver" in window)) {
    passos.forEach((e) => e.classList.add("on")); return () => {};
  }
  let fila = [], timer = null;
  const solta = () => {
    fila.sort((a, b) => (a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING ? -1 : 1));
    let t = 0;
    fila.forEach((e) => {
      e.style.setProperty("--d", `${t}ms`);
      e.classList.add("on");
      t = Math.min(t + (e.matches("li, .faq__item") ? 80 : 160), 1800);
    });
    fila = [];
  };
  const io = new IntersectionObserver((entries) => {
    entries.forEach((en) => { if (en.isIntersecting) { fila.push(en.target); io.unobserve(en.target); } });
    clearTimeout(timer); timer = setTimeout(solta, 40);
  }, { rootMargin: "0px 0px -6% 0px" });
  passos.forEach((e) => io.observe(e));
  return () => { io.disconnect(); clearTimeout(timer); };
}

/* ---------- Ícones ---------- */

const ICON = {
  check: '<path d="m6 12.5 4 4 8-9"/>',
  x: '<path d="M7 7l10 10M17 7 7 17"/>',
  alert: '<path d="M12 4 2.5 20h19z"/><path d="M12 10v4M12 17.2v.1"/>',
  mic: '<rect x="9" y="2" width="6" height="12" rx="3"/><path d="M5 10a7 7 0 0 0 14 0M12 17v5"/>',
  wa: '<path d="M20.5 11.5a8.5 8.5 0 0 1-12.6 7.4L3.5 20l1.2-4.2A8.5 8.5 0 1 1 20.5 11.5z"/><path d="M9 9.5c0 3 2.5 5.5 5.5 5.5l1.2-1.4-1.8-1-1 .8c-1-.4-1.8-1.2-2.2-2.2l.8-1-1-1.8z"/>',
  snow: '<path d="M12 2v20M4.5 6.5l15 11M19.5 6.5l-15 11"/><path d="m9 3.5 3 2 3-2M9 20.5l3-2 3 2M3 10l3.4.6L5 13.8M21 10l-3.4.6 1.4 3.2"/>',
  ac: '<rect x="2.5" y="5" width="19" height="8" rx="2"/><path d="M6 10h12M7 16c0 1.5-1 2.5-1 3.5M12 16c0 1.5-1 2.5-1 3.5M17 16c0 1.5-1 2.5-1 3.5"/>',
  calc: '<rect x="5" y="3" width="14" height="18" rx="2"/><path d="M8 7h8M8 11h2M12 11h2M8 15h2M12 15h2M8 18h2M12 18h2M16 15v3"/>',
  wrench: '<path d="M14.7 6.3a4 4 0 0 0-5.4 5.4l-6.1 6.1a1.5 1.5 0 0 0 2.1 2.1l6.1-6.1a4 4 0 0 0 5.4-5.4l-2.6 2.6-2.1-.5-.5-2.1z"/>',
  pct: '<path d="M19 5 5 19"/><circle cx="7" cy="7" r="2.5"/><circle cx="17" cy="17" r="2.5"/>',
  file: '<path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z"/><path d="M14 3v5h5M9 13h6M9 17h4"/>',
  folder: '<path d="M3 7h7l2 2h9v10a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>',
  star: '<path d="m12 3 2.6 5.6 6 .7-4.5 4.1 1.2 6L12 16.4 6.7 19.4l1.2-6L3.4 9.3l6-.7z"/>',
  grid: '<rect x="4" y="4" width="7" height="7" rx="1.5"/><rect x="13" y="4" width="7" height="7" rx="1.5"/><rect x="4" y="13" width="7" height="7" rx="1.5"/><rect x="13" y="13" width="7" height="7" rx="1.5"/>',
  phone: '<rect x="7" y="2" width="10" height="20" rx="2.5"/><path d="M11 18h2"/>',
  refresh: '<path d="M20 12a8 8 0 1 1-2.3-5.7M20 4v5h-5"/>',
  headset: '<path d="M4 13v-1a8 8 0 0 1 16 0v1"/><rect x="3" y="13" width="4" height="6" rx="1.5"/><rect x="17" y="13" width="4" height="6" rx="1.5"/>',
  pipe: '<path d="M3 8h8a3 3 0 0 1 3 3v10M7 4v8M3 12h4"/><path d="M14 17h7"/>',
  bolt: '<path d="M13 2 4 14h7l-1 8 9-12h-7z"/>',
  drop: '<path d="M12 3s6 6.5 6 11a6 6 0 0 1-12 0c0-4.5 6-11 6-11z"/>',
  bracket: '<path d="M4 4v16M4 8h12l4 4M4 16h8"/>',
  lock: '<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>',
};
const ic = (name, cls = "") => `<svg class="ic ${cls}" viewBox="0 0 24 24" aria-hidden="true">${ICON[name]}</svg>`;
const okIc = (bad) => `<span class="ok${bad ? " ok--bad" : ""}"><svg viewBox="0 0 24 24" aria-hidden="true"><path pathLength="1" d="${bad ? "M7 7l10 10M17 7 7 17" : "m6 12.5 4 4 8-9"}"/></svg></span>`;

/* ---------- Perguntas ---------- */

const TOTAL_QUESTIONS = 8;
let questionCount = 0;

function topBar(number) {
  return `
    <header class="q__top">
      <button class="q__back" type="button" data-back aria-label="Voltar">
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg>
      </button>
      <div class="q__progress" role="progressbar" aria-valuemin="0" aria-valuemax="${TOTAL_QUESTIONS}" aria-valuenow="${number}">
        <span style="width:${(number / TOTAL_QUESTIONS) * 100}%"></span>
      </div>
      <span class="q__count">${number}/${TOTAL_QUESTIONS}</span>
    </header>`;
}

const CORES = ["c-blue", "c-sky", "c-green", "c-orange", "c-purple"];

function question({ id, title, subtitle, options, longa }) {
  const number = ++questionCount;
  return {
    id,
    render: ({ state }) => `
      <section class="q">
        ${topBar(number)}
        <h2 class="q__title reveal${longa ? " q__title--long" : ""}">${title}</h2>
        ${subtitle ? `<p class="q__sub reveal">${subtitle}</p>` : ""}
        <ul class="q__options" role="list">
          ${options.map((o, i) => `
            <li class="reveal" style="animation-delay:${0.1 + i * 0.06}s">
              <button class="opt ${CORES[i % CORES.length]}${state.answers[id] === o.label ? " is-picked" : ""}" type="button" data-option="${i}">
                <span class="opt__emoji" aria-hidden="true">${o.emoji}</span>
                <span class="opt__text"><b>${o.label}</b></span>
                <span class="opt__check" aria-hidden="true"></span>
              </button>
            </li>`).join("")}
        </ul>
      </section>`,
    mount: (el) => {
      let locked = false, timer;
      el.querySelectorAll("[data-option]").forEach((btn) => {
        onTap(btn, () => {
          if (locked) return;
          locked = true;
          window.quizEvent?.("QuizAnswer", { step: id, question: number, option: Number(btn.dataset.option) + 1 });
          el.querySelectorAll(".opt").forEach((b) => b.classList.remove("is-picked"));
          btn.classList.add("is-picked");
          const picked = options[Number(btn.dataset.option)];
          timer = setTimeout(() => next(picked.label), 380);
        });
      });
      return () => clearTimeout(timer);
    },
  };
}

/* ---------- Etapas ---------- */

const STEPS = [
  {
    id: "capa",
    render: () => `
      <section class="cover">
        <p class="cover__tag reveal"><img class="cover__logo" src="img/simbolo.svg?v=4" alt="" width="20" height="20"> Clima no Preço Certo</p>
        <h1 class="reveal">
Quanto sobra pra você numa <span class="hl">instalação de ar-condicionado</span>
depois de pagar o cobre e o ajudante?
        </h1>
        <p class="lede reveal">
Fale o serviço no celular. O <strong class="brand">Clima no Preço Certo</strong> separa material e mão de obra,
calcula a margem e gera um PDF pra enviar pelo WhatsApp.
        </p>
        ${antesDepois(true)}
        <div class="reveal"><button class="btn btn--pulse" type="button" data-next>Começar meu diagnóstico</button></div>
      </section>`,
  },

  question({
    id: "tempo-clima",
    title: "Você instala ar-condicionado há quanto tempo? ❄️",
    options: [
      { emoji: "🟢", label: "Menos de 1 ano" },
      { emoji: "🟡", label: "1 a 3 anos" },
      { emoji: "🟠", label: "3 a 10 anos" },
      { emoji: "🔴", label: "+10 anos" },
    ],
  }),

  question({
    id: "como-orca",
    title: "Como você faz seus orçamentos hoje? 📋",
    options: [
      { emoji: "🤦‍♂️", label: "Faço de cabeça mesmo" },
      { emoji: "📱", label: "Uso calculadora" },
      { emoji: "📝", label: "Anoto no caderno, item por item" },
      { emoji: "🫤", label: "Não sei calcular direito" },
    ],
  }),

  question({
    id: "base-mao-de-obra",
    title: "Na hora de definir o valor da sua mão de obra, em que você se baseia?",
    options: [
      { emoji: "😅", label: "No que costumo cobrar por um serviço parecido" },
      { emoji: "🔩", label: "No preço que vejo outros instaladores cobrando" },
      { emoji: "⏰", label: "No tempo de deslocamento e instalação que vai dar" },
      { emoji: "📋", label: "Num valor por capacidade do aparelho que já tenho definido" },
      { emoji: "🤔", label: "Ainda fico sem saber qual valor passar" },
    ],
  }),

  question({
    id: "cobrou-pouco",
    title: "Já terminou um serviço e percebeu que cobrou pouco pela mão de obra?",
    options: [
      { emoji: "😬", label: "Sim, já aconteceu várias vezes" },
      { emoji: "😰", label: "Sim, principalmente quando precisei de mais cobre ou de um ajudante" },
      { emoji: "🤔", label: "Às vezes fico na dúvida se o que cobrei compensou" },
      { emoji: "🛡️", label: "Ainda não aconteceu comigo, mas quero evitar" },
    ],
  }),

  question({
    id: "reacao-preco",
    title: "Qual dessas situações mais acontece quando você passa o preço pra um cliente?",
    options: [
      { emoji: "😪", label: "Ele pede desconto e eu acabo baixando o valor" },
      { emoji: "❌", label: "Ele diz que achou mais barato e eu tenho dificuldade para explicar o valor" },
      { emoji: "😟", label: "Fico com receio de cobrar mais e perder o serviço" },
      { emoji: "👻", label: "Recebe o preço, mas depois some" },
      { emoji: "✅", label: "Geralmente ele aceita, mas quero apresentar o orçamento de forma mais profissional" },
    ],
  }),

  ((n = questionCount) => ({
    id: "orcamento-detalhado",
    render: () => `
      <section class="q info">
        ${topBar(n)}
        <h2 class="q__title reveal">Seu orçamento precisa mostrar o <span class="hl">trabalho</span> que está por trás do preço.</h2>
        <figure class="shot-wrap reveal">
          <div class="shot"><div class="demo" data-demo="0" role="img" aria-label="Animação do app: o profissional grava um áudio, o material e a mão de obra entram no orçamento, o total aparece e o orçamento vai pro WhatsApp do cliente, que aprova"></div></div>
        </figure>
        <div class="checks" data-checks>
          <p class="checks__title">Assim, tudo fica mais claro:</p>
          <ul role="list">
            <li>${okIc()}<span><b>Material separado</b><small>Tubulação, isolamento, suporte e dreno com o seu preço, sem valor escondido</small></span></li>
            <li>${okIc()}<span><b>Serviços detalhados</b><small>O cliente vê a instalação e os custos de deslocamento, cada um no seu lugar</small></span></li>
            <li>${okIc()}<span><b>Mão de obra visível</b><small>O seu trabalho aparece no orçamento e tem valor</small></span></li>
          </ul>
        </div>
        <p class="punch" data-punch>O cliente entende o que está pagando<br><span class="punch__hl">e não pechincha!</span></p>
        <div class="reveal"><button class="btn btn--pulse" type="button" data-next>Continuar</button></div>
      </section>`,
    mount: (el) => {
      const stop = mountDemo(el.querySelector("[data-demo]"), { passo: 0 });
      const stopReveal = revealOnScroll(el.querySelectorAll("[data-checks], [data-punch]"));
      return () => { stop(); stopReveal(); };
    },
  }))(),

  question({
    id: "tempo-orcamento",
    title: "Quanto tempo você demora para fazer um orçamento? ⏱️",
    options: [
      { emoji: "🕐", label: "Uns 30 minutos" },
      { emoji: "🕜", label: "Mais de 1 hora" },
      { emoji: "📆", label: "Mais de 1 dia" },
      { emoji: "❌", label: "Às vezes nem faço orçamento" },
    ],
  }),

  question({
    id: "o-que-atrapalha",
    title: "O que mais te atrapalha na hora de montar e enviar um orçamento?",
    options: [
      { emoji: "😪", label: "Parar a instalação pra escrever tudo" },
      { emoji: "😬", label: "Juntar tudo, sem esquecer de nenhum material" },
      { emoji: "📲", label: "Enviar de forma profissional" },
      { emoji: "❄️", label: "Já consigo fazer, mas queria simplificar essa parte" },
    ],
  }),

  question({
    id: "usaria-app",
    longa: true,
    title: "Se existisse um aplicativo <span class=\"hl\">MUITO FÁCIL</span> que calcula o orçamento do material, mão de obra e margem de lucro apenas gravando um áudio, você usaria? ❄️",
    options: [
      { emoji: "✅", label: "Com certeza usaria" },
      { emoji: "🤔", label: "Talvez" },
      { emoji: "👊", label: "Tenho interesse" },
    ],
  }),

  ((n = questionCount) => ({
    id: "perdendo-dinheiro",
    render: () => `
      <section class="q info">
        ${topBar(n)}
        <h2 class="q__title reveal">Você pode estar <span class="warn">perdendo dinheiro</span> hoje...</h2>
        <div class="note note--alert reveal">
          <b>Veja só...</b>
          <p>Você provavelmente está cobrando errado nos seus serviços e isso pode estar te fazendo perder muito dinheiro ao longo do ano.</p>
        </div>
        <div class="checks checks--bad" data-checks>
          <p class="checks__title">Erros que podem reduzir sua margem</p>
          <ul role="list">
            <li>${okIc(true)}<span><b>Não mede a distância entre as unidades</b></span></li>
            <li>${okIc(true)}<span><b>Não coloca margem de lucro</b></span></li>
            <li>${okIc(true)}<span><b>Esquece o suporte, o dreno e o deslocamento</b></span></li>
            <li>${okIc(true)}<span><b>Faz tudo de cabeça e demora pra mandar o orçamento</b></span></li>
            <li>${okIc(true)}<span><b>Acaba perdendo serviço pra quem cobra mais barato</b></span></li>
          </ul>
        </div>
        <div class="note note--good reveal" data-punch>
          <b>Agora existe um jeito fácil</b>
          <p>Um aplicativo que faz o orçamento de instalação, manutenção e higienização de forma profissional em poucos minutos.</p>
        </div>
        <figure class="photo reveal">${img("assets/mostrando.jpg", 'width="720" height="960" loading="lazy" decoding="async" alt="Eduardo no local da instalação sorrindo e mostrando o orçamento pronto no aplicativo"')}</figure>
        <div class="reveal"><button class="btn btn--pulse" type="button" data-next>Quero usar o aplicativo</button></div>
      </section>`,
    mount: (el) => seqReveal(el.querySelector("section")),
  }))(),

  ((n = questionCount) => ({
    id: "depoimento",
    skip: () => DEPOIMENTOS_TELA.length < 2, // sem print real, a tela some
    render: () => `
      <section class="q info">
        ${topBar(n)}
        <h2 class="q__title reveal">Veja o resultado do ${DEPOIMENTOS_TELA[0].nome} e do ${DEPOIMENTOS_TELA[1].nome} com o <span class="hl">Clima no Preço Certo</span> 👇</h2>
        <div class="proofs reveal">
          ${DEPOIMENTOS_TELA.map((d) => `
            <figure class="proofs__item">${img(d.print, `alt="Mensagem de ${d.nome} contando o resultado com o aplicativo" width="${d.w}" height="${d.h}" decoding="async"`)}<figcaption>${d.nome}</figcaption></figure>`).join("")}
        </div>
        <div class="checks" data-checks>
          <ul role="list">
            <li>${okIc()}<span><b>Eles fazem orçamento apenas com um áudio</b></span></li>
            <li>${okIc()}<span><b>Melhoraram a margem de lucro</b></span></li>
            <li>${okIc()}<span><b>Estão conseguindo mais clientes por conta dos orçamentos profissionais</b></span></li>
            <li>${okIc()}<span><b>Eles cobram mais pelos serviços</b></span></li>
          </ul>
        </div>
        <div class="reveal"><button class="btn btn--pulse" type="button" data-next>Quero esse resultado também!</button></div>
      </section>`,
    mount: (el) => revealOnScroll(el.querySelectorAll("[data-checks]")),
  }))(),

  {
    id: "diagnostico",
    render: ({ state }) => {
      const a = state.answers;
      const steps = [
        ["Analisando como você faz seus orçamentos", a["como-orca"]],
        ["Calculando como você define a mão de obra", a["base-mao-de-obra"]],
        ["Verificando o que acontece quando você passa o preço", a["reacao-preco"]],
        ["Medindo o tempo que você gasta em cada orçamento", a["tempo-orcamento"]],
        ["Preparando o aplicativo para os seus serviços de climatização", null],
      ];
      const risco = RISCO[a["cobrou-pouco"]] || { nivel: "Alto", pct: 78 };
      const achados = [DIAG["como-orca"][a["como-orca"]], DIAG["base-mao-de-obra"][a["base-mao-de-obra"]], DIAG["reacao-preco"][a["reacao-preco"]]].filter(Boolean);
      const tempo = TEMPO[a["tempo-orcamento"]];
      return `
      <section class="q diag">
        <div class="diag__run" data-run>
          <div class="ring" data-ring style="--p:0">
            <svg viewBox="0 0 120 120" aria-hidden="true"><circle cx="60" cy="60" r="52"/><circle class="ring__bar" cx="60" cy="60" r="52" pathLength="100"/></svg>
            <span class="ring__n" data-pct>0%</span>
          </div>
          <h2 class="q__title">Analisando suas respostas...</h2>
          <ul class="diag__steps" role="list">
            ${steps.map(([t, r]) => `
              <li><span class="diag__ic"><i class="spin"></i><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m6 12.5 4 4 8-9"/></svg></span>
              <span><b>${t}</b>${r ? `<small>Você respondeu: “${r}”</small>` : ""}</span></li>`).join("")}
          </ul>
        </div>

        <div class="diag__res" data-res hidden>
          <p class="diag__tag">Seu diagnóstico</p>
          <h2 class="q__title">Seus serviços estão <span class="warn">deixando dinheiro na mesa</span></h2>
          <div class="risk">
            <div class="risk__top"><span>Nível de atenção sugerido</span><b class="risk__lvl risk__lvl--${risco.nivel.toLowerCase()}">${risco.nivel}</b></div>
            <div class="risk__bar"><i style="--w:${risco.pct}%"></i></div>
            <p class="risk__time">${risco.nivel === "Alto" ? "Do jeito que está, a cada instalação você pode estar pagando parte do material e do seu tempo do próprio bolso." : risco.nivel === "Médio" ? "Tem serviço em que o seu preço não cobre tudo o que entrou, e você só descobre depois." : "Hoje dá certo, mas basta um metro extra de cobre pra conta virar contra você."}</p>${tempo ? `<p class="risk__time">⏱️ ${tempo}</p>` : ""}
          </div>
          <p class="indicador">Percentual ilustrativo com base na sua resposta sobre serviços em que cobrou pouco.</p><div class="finds">
            <p class="checks__title">O que encontramos:</p>
            <ul role="list">
              ${achados.map((f) => `<li><span class="finds__ic">${ic("alert")}</span><span>${f}</span></li>`).join("")}
            </ul>
          </div>
          <div class="note note--good">
            <b>A boa notícia</b>
            <p>Tudo isso se resolve com um orçamento profissional: material, mão de obra e total certinhos, feitos em poucos passos e enviados direto no WhatsApp do cliente.</p>
          </div>
          <button class="btn btn--pulse" type="button" data-next>Ver como resolver</button>
        </div>
      </section>`;
    },
    mount: (el) => {
      if (state.answers.__diagVisto) {
        el.querySelector("[data-run]").hidden = true;
        const res = el.querySelector("[data-res]");
        res.hidden = false; res.classList.add("is-in");
        return null;
      }
      const ring = el.querySelector("[data-ring]");
      const pctEl = el.querySelector("[data-pct]");
      const items = [...el.querySelectorAll(".diag__steps li")];
      const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      const TOTAL = reduce ? 600 : 6200;
      const per = TOTAL / items.length;
      let raf, t0, finishTimer, done = false;
      const tick = (now) => {
        if (!t0) t0 = now;
        const p = Math.min(1, (now - t0) / TOTAL);
        const shown = Math.round(p * 100);
        ring.style.setProperty("--p", shown);
        pctEl.textContent = shown + "%";
        const idx = Math.min(items.length - 1, Math.floor((now - t0) / per));
        items.forEach((li, i) => {
          li.classList.toggle("is-done", i < idx || p === 1);
          li.classList.toggle("is-active", i === idx && p < 1);
        });
        if (p < 1) raf = requestAnimationFrame(tick);
        else if (!done) { done = true; finishTimer = setTimeout(showResult, 450); }
      };
      raf = requestAnimationFrame(tick);
      function showResult() {
        el.querySelector("[data-run]").hidden = true;
        const res = el.querySelector("[data-res]");
        res.hidden = false;
        window.scrollTo(0, 0);
        requestAnimationFrame(() => res.classList.add("is-in"));
        state.answers.__diagVisto = true;
        saveProgress();
      }
      return () => { cancelAnimationFrame(raf); clearTimeout(finishTimer); };
    },
  },

  ((n = questionCount) => ({
    id: "como-usar",
    render: () => `
      <section class="q info">
        ${topBar(n)}
        <h2 class="q__title reveal">Veja como é fácil usar o aplicativo <span class="hl">Clima no Preço Certo</span></h2>
        <div class="how">
          ${[
            ["Fale o serviço", "Grave um áudio com o cliente, o serviço e as medidas. Ex.: “Para Márcia, instalar split de doze mil BTUs com três metros de cobre e suporte.” O app entende e monta o orçamento.", "c-blue"],
            ["Confira o orçamento", "Material, mão de obra e o total já prontos e separados. Toque no que quiser mudar e coloque um imprevisto se precisar.", "c-purple"],
            ["Envie no WhatsApp", "O cliente recebe o orçamento em PDF com o nome e a logo da sua empresa e aprova respondendo a mensagem.", "c-green"],
          ].map(([t, d, cor], i) => `
            <article class="how__step ${cor}">
              <span class="how__n" aria-hidden="true">${i + 1}</span>
              <div class="how__body">
                <small class="how__eyebrow">Passo ${i + 1} de 3</small>
                <h3>${t}</h3>
                <p>${d}</p>
              </div>
              <div class="shot shot--sm"><div class="demo" data-demo="${i + 1}" role="img" aria-label="${t}"></div></div>
            </article>`).join("")}
        </div>
        <div class="reveal"><button class="btn btn--pulse" type="button" data-next>Quero o meu aplicativo</button></div>
      </section>`,
    mount: (el) => {
      const stops = [...el.querySelectorAll("[data-demo]")].map((d) => mountDemo(d, { passo: Number(d.dataset.demo) }));
      return () => stops.forEach((f) => f());
    },
  }))(),

  {
    id: "oferta",
    render: () => {
      const preco = CONFIG.preco ? `R$ ${CONFIG.preco}` : `<span class="todo">R$ ??</span>`;
      const lista = (itens, bad) => `<ul role="list">${itens.map((t) => `<li>${okIc(bad)}<span><b>${t}</b></span></li>`).join("")}</ul>`;
      return `
      <section class="pv">
        <div class="pv__bar">
          <button class="q__back" type="button" data-restart aria-label="Voltar e refazer o quiz do início">
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg>
          </button>
        </div>

        <header class="pv__hero">
          <h1 class="pv__h1 reveal">Faça <span class="hl">orçamentos profissionais de climatização por voz</span></h1>
          <figure class="story reveal" data-story aria-label="Animação: Dona Márcia pergunta pela instalação do split, Eduardo manda um áudio, ela recebe o orçamento, aprova no WhatsApp e o split é instalado"></figure>
        </header>

        <div class="perks" data-checks>
          <article class="perk c-blue">
            <div class="perk__top"><p class="perk__stat"><b>1</b><span><strong>áudio</strong><small>pra começar o orçamento</small></span></p><span class="perk__ic">${ic("mic")}</span></div>
            <h3>Orçamento automático por áudio</h3>
            <p>Grave um áudio falando o serviço e o orçamento fica pronto. Acabou a conta de cabeça e o caderno: enquanto o concorrente ainda está calculando, <b>você já mandou o orçamento pro cliente.</b></p>
          </article>
          <article class="perk c-green">
            <div class="perk__top"><p class="perk__stat"><b>1</b><span><strong>PDF</strong><small>pra mandar no WhatsApp</small></span></p><span class="perk__ic">${ic("wa")}</span></div>
            <h3>Envio direto no WhatsApp</h3>
            <p>É tão rápido quanto mandar um áudio. O cliente recebe um orçamento detalhado em PDF e <b>confia mais no seu serviço.</b></p>
            <div class="perk__pdf"><i>PDF</i><span><b>Orcamento-0428.pdf</b><small>enviado agora</small></span><em>✓✓</em></div>
          </article>
          <article class="perk c-purple">
            <div class="perk__top"><p class="perk__stat"><b>1</b><span><strong>app só</strong><small>pra todos os serviços</small></span></p><span class="perk__ic">${ic("star")}</span></div>
            <h3>Todos os serviços de climatização em um lugar só</h3>
            <div class="perk__chips">${["Split 9.000 BTU","Split 12.000 BTU","Split 18.000 BTU","Split 24.000 BTU","Cassete","Piso-teto","Higienização","Manutenção","Desinstalação","Visita técnica","Dreno","Tubulação"].map((t) => `<span>${t}</span>`).join("")}<span class="more">e muito mais</span></div>
          </article>
        </div>

<div class="vs" data-checks><div class="vs__col vs__col--bad"><p class="vs__h">Antes</p><p>“Pra instalar fica uns R$ 800.”</p><p>“Mas já vem com o suporte? E os tubos?”</p></div><div class="vs__col vs__col--good"><p class="vs__h">Depois</p><p>Split de 12.000 BTU, 3 m de linha, suporte e instalação. Total de R$ 850,00.</p><p>“Agora entendi. Pode vir na sexta?”</p></div></div>

        <div class="vs" data-checks>
          <div class="vs__col vs__col--bad">
            <p class="vs__h"><span>😩</span>Sem o app</p>
            <ul role="list">${["Passa a noite somando item por item no caderno", "Esquece o suporte, o dreno e os metros extras de cobre", "Manda o preço solto no WhatsApp", "Cliente compara com uma proposta sem materiais", "Tubulação extra na hora de instalar sai do seu bolso", "Baixa o preço pra não perder o serviço"].map((t) => `<li>${t}</li>`).join("")}</ul>
          </div>
          <div class="vs__col vs__col--good">
            <p class="vs__h"><span>😎</span>Com o app</p>
            <ul role="list">${["Grava um áudio e o orçamento sai pronto", "Material e consumível entram separados na conta", "Manda o PDF com o nome e a logo da empresa", "Cliente vê os metros de cobre no orçamento", "Coloca o imprevisto e o novo total aparece na hora", "Mostra o trabalho e cobra o valor justo"].map((t) => `<li>${t}</li>`).join("")}</ul>
          </div>
        </div>

        <h2 class="pv__h2 reveal">Se você é instalador, provavelmente já passou por isso...</h2>
        <ul class="pains" role="list" data-checks>
          ${[["😩", "Passou a noite somando os custos de cada instalação no caderno pra mandar um orçamento"], ["😬", "Esqueceu o suporte, o cabo ou o isolamento e pagou do próprio bolso"], ["😤", "Ouviu “o outro cobrou mais barato” sem saber se o outro orçamento incluía a tubulação"], ["😰", "Chegou pra instalar e a condensadora ficava mais longe do que parecia"], ["🚚", "Esqueceu de colocar o deslocamento e o ajudante"], ["👻", "Mandou o preço e o cliente sumiu"]].map(([e, t]) => `<li><span class="pains__e">${e}</span><span>${t}</span></li>`).join("")}
        </ul>

        <div class="turn reveal"><p>O problema <span>não</span> é falta de serviço...</p><i aria-hidden="true"></i></div>
        <h2 class="pv__h2 reveal">O problema é não saber <span class="warn">calcular o orçamento certo</span></h2>
        <div class="numbered" data-checks>
          <p class="checks__title">Erros que podem reduzir sua margem</p>
          <ol role="list">
            ${["Você passa o preço de cabeça e esquece material.", "O cobre extra, o isolamento e o dreno não entram na conta.", "Você não coloca margem de lucro.", "O cliente não vê o que está pagando e pede desconto.", "O orçamento demora e o cliente fecha com outro."].map((t, i) => `<li><i>0${i + 1}</i><span>${t}</span></li>`).join("")}
          </ol>
        </div>
        <p class="punch punch--static reveal">É por isso que você trabalha muito <span class="punch__hl">e ganha pouco</span></p>

        <figure class="photo reveal">${img("assets/dupla.jpg", 'width="720" height="960" loading="lazy" decoding="async" alt="Eduardo e o ajudante olhando o orçamento ao lado da condensadora"')}</figure>

        <div class="meet reveal">
          <p class="meet__tag">Conheça o</p>
          <h2 class="meet__marca"><img src="img/logo-completa.svg?v=4" alt="Clima no Preço Certo" width="600" height="372" loading="lazy"></h2>
          <p>O aplicativo que faz o orçamento completo de instalação e manutenção para você com apenas um áudio gravado, em poucos minutos.</p>
          <p class="meet__sub">Você só precisa:</p>
          <ol class="meet__steps">
            <li><i>1</i>Grave o áudio</li>
            <li><i>2</i>Fale o serviço, as medidas e o material</li>
            <li><i>3</i>O orçamento fica pronto, separado em material e mão de obra</li>
          </ol>
          <p class="meet__ok">✅ Simples assim</p>
        </div>

        <h2 class="pv__h2 reveal">O que esse aplicativo faz?</h2>
        <div class="feats" data-checks>
          <p class="checks__title">Com o Clima no Preço Certo você consegue...</p>
          <ul role="list">
            ${[["mic", "Monta o orçamento por áudio: você fala o serviço e as medidas e ele preenche os itens.", "c-blue"], ["grid", "Já vem com os serviços da empresa, com preço de referência que você ajusta pro seu.", "c-orange"], ["wrench", "Separa material e mão de obra: cobre, suporte e dreno de um lado e instalação do outro.", "c-purple"], ["alert", "Adiciona imprevisto: acesso difícil, retirada do aparelho antigo ou nova visita. O total novo aparece na hora.", "c-orange"], ["file", "Gera o PDF com o seu nome e a sua logo, com validade e a sua garantia escritas.", "c-red"], ["wa", "Prepara o PDF para compartilhar com o cliente pelo WhatsApp.", "c-green"], ["refresh", "Lembrete de retorno: avisa a hora de chamar o cliente de volta pra limpeza do split.", "c-blue"]].map(([i, t, cor]) => `<li><span class="feats__ic ${cor}">${ic(i)}</span><span>${t}</span></li>`).join("")}
          </ul>
        </div>

        <div class="note note--good reveal"><b>Esse aplicativo não é só para fazer orçamento.</b><p>É pra você ganhar mais dinheiro como instalador.</p></div>
        <div class="checks checks--tight" data-checks>
          <p class="checks__title">Com ele você pode:</p>
          ${lista(["Para de pagar material do próprio bolso", "Coloca a metragem de cobre e o suporte em todo orçamento", "Passa mais confiança e o cliente pechincha menos", "Responde o cliente na hora, antes do concorrente", "Mostra a diferença entre o seu material e o da outra proposta", "Ganha de volta as noites que passava no caderno"])}
        </div>

        ${DEPOIMENTOS.length ? `
        <h2 class="pv__h2 reveal">Veja o que outros instaladores estão falando...</h2>
        <div class="proofs">
          ${DEPOIMENTOS.map((d) => `<figure class="proofs__item reveal">${img(d.print, `alt="Depoimento de ${d.nome} no WhatsApp" width="${d.w}" height="${d.h}" loading="lazy" decoding="async"`)}<figcaption>${d.nome}</figcaption></figure>`).join("")}
        </div>` : ""}

        <div class="nofee reveal">
          <p class="nofee__k">Modelo de pagamento</p>
          <p class="nofee__big"><s>Sem mensalidade</s><br><s>sem taxas</s><br><span>para sempre.</span></p>
          <p>Hoje você não vai pagar mensalidade. Você paga <b>APENAS UMA vez</b> e o aplicativo é seu para sempre!</p>
        </div>

        <div class="box" data-checks>
          <p class="checks__title">Você receberá...</p>
          <ul role="list">
            ${[
              ["phone", "Aplicativo de orçamento por áudio", "c-blue"],
              ["file", "Criador de orçamento em PDF", "c-red"],
              ["drop", "Serviços de climatização já cadastrados, com preço que você ajusta", "c-orange"],
              ["alert", "Imprevisto que soma no total na hora", "c-orange"], ["refresh", "Lembrete de retorno do cliente", "c-purple"], ["refresh", "Cópia de segurança", "c-purple"],
              ["headset", "Cadastro de clientes", "c-green"],
            ].map(([i, t, cor]) => `<li><span class="box__ic ${cor}">${ic(i)}</span><span>${t}</span><em>Incluso</em></li>`).join("")}
          </ul>
        </div>

        <div class="offer reveal" id="oferta">
          <p class="offer__price">${preco}</p>
          <a class="btn btn--pulse" data-checkout role="link" aria-disabled="true">Comprar agora</a>
        </div>
      </section>`;
    },
    mount: (el) => {
      const stopStory = window.mountHistoria ? window.mountHistoria(el.querySelector("[data-story]")) : () => {};
      const stopReveal = seqReveal(el.querySelector("section"));
      let destination;
      try { const url = new URL(CONFIG.checkoutUrl); if(url.protocol==='https:') destination=window.quizCheckout?.(url.href)||url.href; } catch {}
      el.querySelectorAll("[data-checkout]").forEach((link, index) => {
        if (!destination) {link.title='Pagamento indisponível no momento';return;}
        link.removeAttribute('aria-disabled');link.href=destination;
        link.rel = "noopener noreferrer";
        link.target = "_blank";
        link.addEventListener("click", () => {
          window.quizEvent?.("QuizOfferClick", { position: index + 1 });
          window.quizEvent?.("QuizCheckoutClick");
        });
      });
      return () => { stopStory(); stopReveal(); };
    },
  },
];

// Antes x depois (capa e página). O cartão do "depois" é HTML por cima da foto.
function antesDepois(prioridade) {
  const carga = prioridade ? 'fetchpriority="high"' : 'loading="lazy" decoding="async"';
  return `
    <div class="ba reveal" role="img" aria-label="Antes: Eduardo fazendo a conta no caderno. Depois: Eduardo fazendo o orçamento por áudio no local da instalação.">
      <figure class="ba__item ba__item--before">${img("assets/antes.jpg", `alt="" width="720" height="960" ${carga}`)}<figcaption>Antes</figcaption><span class="valores conta" aria-hidden="true">420 + 240 + 90 + 100 = ?</span></figure>
      <figure class="ba__item ba__item--after">${img("assets/depois.jpg", `alt="" width="720" height="960" ${carga}`)}<figcaption>Depois</figcaption><span class="valores orcado" aria-hidden="true">${ic("mic")}<span><small>Split 12.000 BTU</small>R$ 850,00</span></span></figure>
    </div>`;
}

/* Demonstração animada */
const APP_V = "?v=4";
function mountDemo(host, { passo = 0 } = {}) {
  if (!host) return () => {};
  const url = `app/demonstracao.html${APP_V}&demo=1&frame=0&abertura=0${passo ? `&passo=${passo}` : ""}`;
  host.innerHTML = `<iframe class="demo__app" title="Demonstração do app Clima no Preço Certo" tabindex="-1" aria-hidden="true"></iframe>`;
  const fr = host.firstElementChild;
  // no celular, rodar 3 apps ao mesmo tempo pesa: só carrega quando chega perto da tela e descarrega quando sai
  let ligado = false;
  const liga = (v) => { if (v === ligado) return; ligado = v; fr.src = v ? url : "about:blank"; };
  const vis = "IntersectionObserver" in window ? new IntersectionObserver(([e]) => liga(e.isIntersecting), { rootMargin: "150px 0px" }) : null;
  if (vis) vis.observe(host); else liga(true);
  // 44 px de barra de status em cima (onde fica a câmera do celular), o app começa logo abaixo
  const ajustar = () => { const w = host.clientWidth; if (w) { const s = w / 390; fr.style.transform = `scale(${s})`; fr.style.top = `${44 * s}px`; } };
  ajustar();
  const ro = "ResizeObserver" in window ? new ResizeObserver(ajustar) : null;
  if (ro) ro.observe(host);
  return () => { if (ro) ro.disconnect(); if (vis) vis.disconnect(); };
}

/* ---------- História do topo da página ----------
   Desenho animado em loop: fica em js/historia.js (window.mountHistoria). */

/* ---------- Motor ---------- */

const app = document.getElementById("app");
let cleanup = null;
const SAVE_KEY = "quiz-clima-no-preco-certo:v1";
let restoredScroll = 0;

function saveProgress() {
  try {
    localStorage.setItem(SAVE_KEY, JSON.stringify({ stepId: STEPS[state.step].id, answers: state.answers, scroll: Math.round(window.scrollY) }));
  } catch (_) {}
}

function restoreProgress() {
  try {
    const saved = JSON.parse(localStorage.getItem(SAVE_KEY) || "null");
    if (!saved) return;
    const i = STEPS.findIndex((s) => s.id === saved.stepId);
    if (i < 0) return;
    state.step = i;
    state.answers = {};
    const parser = document.createElement('div');
    for (const step of STEPS) {
      if (!saved.answers || !Object.hasOwn(saved.answers,step.id) || !step.id || !['tempo-clima','como-orca','base-mao-de-obra','cobrou-pouco','reacao-preco','tempo-orcamento','o-que-atrapalha','usaria-app'].includes(step.id)) continue;
      parser.innerHTML=step.render({state});
      if ([...parser.querySelectorAll('.opt__text b')].some(item=>item.textContent===saved.answers[step.id])) state.answers[step.id]=saved.answers[step.id];
    }
    if(saved.answers?.__diagVisto===true) state.answers.__diagVisto=true;
    restoredScroll = saved.scroll || 0;
  } catch (_) {}
}

/* ---------- Cookie de "já fez o quiz" ----------
   Quem chegou na página de vendas ganha um cookie de 1 ano: voltando ao link, cai direto na página de vendas,
   mesmo se o navegador limpou o progresso salvo. A setinha de voltar da página de vendas apaga e recomeça. */
const COOKIE_FEITO = "clima_quiz_feito";
const temCookie = () => { try { return document.cookie.split("; ").some((c) => c.startsWith(COOKIE_FEITO + "=")); } catch (_) { return false; } };
const gravaCookie = () => { try { document.cookie = `${COOKIE_FEITO}=1; max-age=31536000; path=/; SameSite=Lax${location.protocol === "https:" ? "; Secure" : ""}`; } catch (_) {} };
const apagaCookie = () => { try { document.cookie = `${COOKIE_FEITO}=; max-age=0; path=/`; } catch (_) {} };

let scrollTimer = null;
window.addEventListener("scroll", () => {
  if (scrollTimer) return;
  scrollTimer = setTimeout(() => { scrollTimer = null; saveProgress(); }, 400);
}, { passive: true });

function render() {
  if (cleanup) { cleanup(); cleanup = null; }
  const step = STEPS[state.step];
  const oldProgress = app.querySelector(".q__progress span")?.style.width;
  app.innerHTML = step.render({ state });
  app.dataset.step = step.id;
  window.quizEvent?.("QuizStep", { step: step.id });
  const bar = app.querySelector('.q__progress span');
  if (bar && oldProgress && !matchMedia('(prefers-reduced-motion: reduce)').matches) bar.animate([{width:oldProgress},{width:bar.style.width}],{duration:500,easing:'cubic-bezier(.2,.8,.2,1)'});
  const title=app.querySelector('h1,h2');
  if(title){title.tabIndex=-1; title.focus({preventScroll:true});}
  const y = restoredScroll; restoredScroll = 0;
  window.scrollTo(0, y);
  if (y) requestAnimationFrame(() => window.scrollTo(0, y));
  saveProgress();
  if (step.id === "oferta") gravaCookie();
  const nextBtn = app.querySelector("[data-next]");
  if (nextBtn) onTap(nextBtn, () => {
    window.quizEvent?.(step.id === "capa" ? "QuizStart" : "QuizNext", { step: step.id });
    next();
  });
  const backBtn = app.querySelector("[data-back]");
  if (backBtn) onTap(backBtn, back);
  const restartBtn = app.querySelector("[data-restart]");
  if (restartBtn) onTap(restartBtn, restart);
  if (step.mount) cleanup = step.mount(app, { state }) || null;
}

const pula = (i) => STEPS[i] && STEPS[i].skip && STEPS[i].skip();

function next(answer) {
  const step = STEPS[state.step];
  if (answer !== undefined) state.answers[step.id] = answer;
  if (step.onNext) step.onNext(state);
  let i = state.step + 1;
  while (i < STEPS.length - 1 && pula(i)) i++;
  if (i < STEPS.length) {
    if (STEPS[i].id === "oferta") window.quizEvent?.("QuizComplete");
    state.step = i; render();
  }
}

function back() {
  window.quizEvent?.("QuizBack", { step: STEPS[state.step].id });
  let i = state.step - 1;
  while (i > 0 && pula(i)) i--;
  if (i >= 0) { state.step = i; render(); }
}

function restart() {
  window.quizEvent?.("QuizRestart");
  try { localStorage.removeItem(SAVE_KEY); } catch (_) {}
  apagaCookie();
  state.step = 0; state.answers = {};
  render();
}

restoreProgress();
// já fez o quiz antes: abre direto na página de vendas
if (temCookie() && STEPS[state.step].id !== "oferta") { state.step = STEPS.findIndex((s) => s.id === "oferta"); restoredScroll = 0; }
if (pula(state.step)) state.step = Math.min(state.step + 1, STEPS.length - 1);
render();


