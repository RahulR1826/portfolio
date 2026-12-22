// Writes index.html. Edit the copy here, then run: node tools/page.mjs
import fs from 'fs';
const GH = 'https://github.com/RahulR1826/';
const repo = r => `<a class="btn" href="${r.startsWith('http') ? r : GH + r}">GitHub repo</a>`, live = (u, t) => u ? `<a class="btn line" href="${u}">${t}</a>` : '';
const show = (q) => `<div class="show" data-fx="${q.fx}" style="--n:${q.shots.length}"><div class="pin"><div class="frame">${q.shots.map(([f, alt]) => `<figure><img src="/media/${f}.webp" width="1280" height="800" loading="lazy" alt="${alt}"></figure>`).join('')}</div><div class="caps">${q.shots.map(s => `<p>${s[2]}</p>`).join('')}<div class="ticks" aria-hidden="true">${q.shots.map(() => '<i></i>').join('')}</div></div></div></div>`;
const dl = f => f ? `<dl>${f.map(([a, b]) => `<div><dt>${a}</dt><dd>${b}</dd></div>`).join('')}</dl>` : '';
const project = (q, i) => `
<section class="project${i % 2 ? ' flip' : ''}" id="${q.id}" data-scene="${q.scene}" aria-labelledby="t-${q.id}">
  <div class="act"><h2 class="title elastic" id="t-${q.id}" aria-label="${q.name}">${q.name.toUpperCase()}</h2><p class="lede">${q.lede}</p>${q.now || ''}<p class="btns">${repo(q.repo)}${live(q.live, 'Live demo')}</p></div>
  <div class="copy">${q.body}${dl(q.facts)}<p class="note">${q.note}</p></div>
  ${show(q)}
</section>`;
const P = [
  { id: 'signsense', scene: 'saathi', name: 'SignSense', fx: 'deck', repo: 'signsense2.0', lede: 'Video calls where Indian Sign Language is understood on both ends.', now: '<p class="now" aria-hidden="true">Signing now: <b id="sign">Hello</b></p>',
    body: '<p>The signer’s own browser recognises 39 signs from the webcam and sends the word across. On the other side Saathi, a 3D guide, signs the reply back. No video is uploaded or stored.</p><p>The figure beside this text is Saathi, performing the animations from the app.</p>',
    facts: [['Right sign first, official test', '96.7%'], ['Right sign first, unseen recordings', '86.4%'], ['Supported signs sent as a wrong word', '0 of 231']], note: 'Measured on the INCLUDE dataset, not yet with new people at real webcams. Next.js, FastAPI, PyTorch, ONNX, MediaPipe, WebRTC.',
    shots: [['signsense-call', 'A SignSense call with the caption Hello and Saathi signing it', 'A live call. “Hello” arrives as a caption and a sign.'], ['signsense-dictionary', 'The SignSense dictionary of signs', 'The dictionary of every sign Saathi knows.'], ['signsense-recognition', 'A recognised sign waiting before it is sent', 'A recognised sign waits a moment, so it can be cancelled.']] },
  { id: 'maverick', scene: 'engine', name: 'Maverick', fx: 'scan', repo: 'maverick-ai-rul', lede: 'How many flights does this engine have left? Airlines can find out together without sharing their data.',
    body: '<p>Maverick trains one failure-prediction model across several operators with federated learning, so raw sensor data never leaves its owner. It uses NASA’s C-MAPSS engine simulations and a digital twin of each engine.</p><p>Paper: Priyadarshini A. S. and Rahul R., <cite>Federated Learning for Aircraft Engine Prognostics</cite>, NICEDT-2027, provisionally accepted. I am second author.</p>',
    facts: [['Error when operators train together', '13.9 cycles'], ['Error when each trains alone', '16.3 cycles'], ['Training runs behind the study', '500']], note: 'Test RMSE on FD001, five seeds. PyTorch, FedAvg, LSTM, FastAPI, React.',
    shots: [['maverick-twin', 'Digital twin of engine 34 with 6 cycles left', 'The digital twin. Engine 34 has six cycles left.'], ['maverick-training', 'Validation error falling each training round', 'Error falling with each round of shared training.'], ['maverick-results', 'Results explorer with every seed plotted', 'Every seed is plotted, not only the average.']] },
  { id: 'myconnect', scene: 'india', name: 'My Connect', fx: 'drum', repo: 'my-connect', live: 'https://myconnect-cnvl.onrender.com', lede: 'One switchboard for a business with branches everywhere.',
    body: '<p>Customers call one number. The system finds who they are, rings the right person, records the call, and holds the next one until the outcome is saved.</p><p>It makes real phone calls through Exotel and reviews them with AI. I led Team ATMEN, who built it for the Innovex hackathon.</p>',
    facts: [['Roles, each with its own view', '4'], ['Automated tests across server, API and mobile', '288']], note: 'The live demo can take a minute to wake up. React, Node.js, MySQL, Redis, Socket.IO, WebRTC, Flutter.',
    shots: [['myconnect-map', 'Map of India with branches sized by calls', 'Branches sized by the calls they take.'], ['myconnect-dashboard', 'Organisation dashboard at night', 'The night console, for people on late shifts.'], ['myconnect-lead', 'A customer record with call history', 'One customer, with every call on one timeline.']] },
  { id: 'proctorai', scene: 'face', name: 'ProctorAI', fx: 'lid', repo: 'ProctorAI', lede: 'An exam room that notices when you look away.', now: '<p class="now" aria-hidden="true">Gaze: <b id="gaze">centre</b></p>',
    body: '<p>ProctorAI watches an online exam through the student’s webcam. It tracks gaze, mouth movement and head position, and spots phones, earphones or a second person.</p><p>Each event is saved with its time, and the teacher gets a PDF report. I built it during my internship at NIELIT Calicut.</p><p>The face here is mine, drawn from 478 landmarks. It follows your cursor.</p>', note: 'Python, Flask, YOLOv8, MediaPipe Face Mesh, OpenCV, SQLite.',
    shots: [['proctor-exam', 'ProctorAI exam screen with a sample question and camera panel', 'The exam, with the camera check beside it. Sample question.'], ['proctor-report', 'Four charts of attention, head pose and events from a test session', 'A real test session, charted second by second.'], ['proctor-home', 'ProctorAI home page', 'The front door for teachers and students.']] },
];
const IT = { fx: 'slats', shots: [['itantra-sent', 'iTantra console after sending a 34 byte message', 'One message sent: 34 bytes in place of 137,816.'], ['itantra-alert', 'iTantra console showing an alert banner', 'Alerts jump the queue and take over the screen.'], ['itantra-ready', 'iTantra console ready to transmit', 'Hold to talk, like a walkie-talkie.']] };
const small = [['campusos', 'CampusOS', '17 AI agents behind one front desk for college services, routed with LangGraph.', 'campus_os'], ['nexus', 'NexusCall', 'An AI telecaller that phones a contact list and writes up each conversation. My Connect grew out of it.', 'NexusCall-AI-Telecaller-System', 'https://ai-telecaller-frontend.vercel.app'], ['trellis', 'Trellis', 'A learning platform that grows a study path from what you can already do.', 'trellis-frontend'], ['queueless', 'QueueLess', 'Book your place in a queue from your phone instead of standing in it.', 'queueless-frontend', 'https://queueless-frontend-mu.vercel.app']];
const tools = [['Languages', 'Python, Java, C, C++, JavaScript'], ['Web', 'React, Node.js, Express, Django, Spring Boot'], ['Data and AI', 'Pandas, NumPy, PySpark, LangChain, LangGraph, Power BI']];
const stops = [['2024', 'Started B.Tech in AI and Data Science', 'Sri Eshwar College of Engineering, Coimbatore. Graduating in 2028. CGPA 7.78.', 'Sri Eshwar College'], ['2025', 'Data Analytics and AI intern, NIELIT Calicut', 'Four weeks building the exam proctoring system that became ProctorAI.', 'NIELIT Calicut'], ['2025', 'Three hackathon awards', 'Winner at Freshathon. Winner at Designathon. Second runner-up at Createathon.', 'Three awards'], ['2026', 'Data Engineering and Generative AI intern, CodeBooster', 'PySpark pipelines, retrieval systems and agent workflows, ending in an AI telecalling agent.', 'CodeBooster'], ['2026', 'Five certificates', 'Goethe-Zertifikat A1 German. NPTEL in Social Networks, Design Thinking and Database Management. SoloLearn in Machine Learning.', 'Five certificates']];
const html = `<!doctype html>
<html lang="en"><head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Rahul R, AI engineer in training</title>
<meta name="description" content="Rahul R builds AI that sees, listens and predicts: sign language video calls, aircraft engine prognostics, and a live call centre platform.">
<meta name="theme-color" content="#0a0a0b"><meta property="og:title" content="Rahul R"><meta property="og:description" content="I build AI that sees, listens and predicts."><meta property="og:type" content="website"><meta property="og:image" content="https://rahulr1826-portfolio.vercel.app/media/og.jpg">
<link rel="canonical" href="https://rahulr1826-portfolio.vercel.app/"><link rel="icon" href="/favicon.svg" type="image/svg+xml">
<link rel="preload" href="/fonts/Ronzino-Regular.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="/src/style.css"></head>
<body>
<a class="skip" href="#work">Skip to projects</a>
<canvas id="stage" aria-hidden="true"></canvas>
<div class="hud" aria-hidden="true"><div class="lock" id="lock"><i></i><i></i><i></i><i></i><span id="lockText">Face 1</span></div><div id="parts"></div></div>
<header class="nav"><a class="brand" href="#top">Rahul R</a><nav aria-label="Main"><a href="#work">Work</a><a href="#about">About</a><a href="#experience">Experience</a><a href="#contact">Contact</a><button id="pause" type="button" aria-label="Pause motion">Pause</button></nav></header>
<main>
<section class="hero" id="top"><div class="pin"><div class="hero-in">
  <img class="me" src="/media/rahul-hero.webp" width="1086" height="1448" alt="Rahul R in a black suit at night, lit by red light">
  <canvas id="photo" aria-hidden="true"></canvas>
  <div class="hero-copy"><p class="lede">I build AI that sees, listens and predicts.</p><p>Third-year AI and Data Science student in Coimbatore. Open to internships.</p><p class="btns"><a class="btn" href="#work">See the work</a><a class="btn line" href="/Rahul-R-Resume.pdf" target="_blank" rel="noopener">Resume</a></p></div>
  <h1 class="name elastic" aria-label="Rahul R">RAHUL R</h1>
</div></div></section>

<section class="about" id="about" data-scene="dust">
  <p class="say">I learn by building the whole thing. The model, the server it runs on, and the screen a person touches. Then I test it until I can say exactly where it fails.</p>
</section>

<div id="work">${P.map(project).join('')}
<section class="project itantra" id="itantra" data-scene="hush" aria-labelledby="t-itantra">
  <div class="track"><div class="pin"><canvas id="bytes" role="img" aria-label="4,053 dots stand for a four-second voice clip. All but one fall away. The one left is the 34 bytes of text iTantra sends instead."></canvas>
    <div class="itantra-copy"><h2 class="title elastic" id="t-itantra" aria-label="iTantra">ITANTRA</h2><div class="beats"><p class="lede beat">Four seconds of speech is 137,816 bytes. Each dot here is 34 of them.</p><p class="lede beat">The words iTantra sends instead fit in one.</p></div><p class="btns">${repo('https://github.com/jayanarayanmenonnettath2024aids/iTantra')}</p></div>
  </div></div>
  <div class="copy"><p>iTantra turns speech into text on the device, sends only the words, and speaks them again at the other end. It runs offline, for radio links too weak to carry a voice.</p>${dl([['The full packet, with addressing', '284 bytes'], ['From voice to voice, on a laptop', 'About 0.8 s']])}<p class="note">Our team’s prototype for Smart India Hackathon 2026. I was a key developer alongside a teammate.</p></div>
  ${show(IT)}
</section>

<section class="also" data-scene="hush" aria-labelledby="t-also"><div class="pin"><h2 id="t-also">Also built</h2><ul>${small.map(([f, n, d, r, u]) => `
  <li><h3>${n}</h3><div class="more"><div><p>${d}</p><p class="btns">${repo(r)}${live(u, 'Live site')}</p></div></div><img src="/media/${f}.webp" width="1280" height="800" loading="lazy" alt="${n} home screen"></li>`).join('')}
</ul></div></section>

<section class="tools" data-scene="hush" aria-labelledby="t-tools"><div class="pin"><h2 id="t-tools">What I work with</h2>${tools.map(([n, l]) => `
  <div class="band"><h3>${n}</h3><p class="run"><span>${l.split(', ').map(w => `<b>${w}</b>`).join(' ')}</span></p></div>`).join('')}
</div></section>
</div>

<section class="exp" aria-labelledby="t-exp"><span class="anchor" id="experience"></span><div class="pin"><canvas id="journey" aria-hidden="true"></canvas><span class="tag" aria-hidden="true"></span><i class="edge" aria-hidden="true"></i><div class="exp-in"><h2 id="t-exp">Experience</h2><ol>${stops.map(([y, t, d, g]) => `
  <li data-tag="${g}"><p class="year">${y}</p><h3>${t}</h3><p>${d}</p></li>`).join('')}
</ol></div></div></section>

<section class="contact" aria-labelledby="t-contact"><span class="anchor" id="contact"></span><div class="pin"><canvas id="voice" aria-hidden="true"></canvas><div class="contact-in">
  <h2 class="talk" id="t-contact"><span>LET’S</span> <span>TALK</span></h2>
  <div class="reach"><p class="lede">I’m looking for an internship where the model has to work outside the notebook.</p>
  <div><p class="mail"><a href="mailto:rahulramesh18206@gmail.com">rahulramesh18206<wbr>@gmail.com</a></p>
  <p class="btns"><button class="btn" id="copy" type="button">Copy email</button><a class="btn line" href="tel:+918148645121">+91 81486 45121</a><a class="btn line" href="https://www.linkedin.com/in/rahulr513b21329/">LinkedIn</a><a class="btn line" href="https://github.com/RahulR1826">GitHub</a><a class="btn line" href="/Rahul-R-Resume.pdf" target="_blank" rel="noopener">Resume</a></p><p id="copied" role="status"></p></div></div>
  <p class="credit">SignSense’s sign motion is adapted from the INCLUDE dataset, <a href="https://zenodo.org/records/4010759">CC BY 4.0</a>.</p>
</div></div></section>
</main>
<script type="module" src="/src/main.js"></script>
</body></html>
`;
fs.writeFileSync('index.html', html);
