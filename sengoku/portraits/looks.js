(function portraits(TK, game, profiles) {
  const files = TK.PORTRAIT_FILES;
  const roster = new Map();
  for (const sc of TK.SCENARIOS) {
    for (const g of sc.generals) {
      if (!roster.has(g.name)) roster.set(g.name, { ...g, year: sc.year, clan: ((sc.factions || []).find(f => f.id === g.faction) || {}).color });
    }
  }

  // 決定縮圖輪廓的個人特徵，已經有照片的人物不經過這一層。
  const individual = {
    宋美齡:{hat:'wave',age:'young',skin:'fair',color:'#395f63',eyes:'calm',tilt:-4},
    周恩來:{hat:'part',eyebrow:11,eyes:'calm',color:'#445360',haircut:'swept',beard:'mustache',tilt:-3},
    毛澤東:{hat:'part',fat:true,eyes:'calm',eyebrow:4,haircut:'high',color:'#50534a',tilt:3},
    麥克阿瑟:{hat:'cap',age:'old',hair:'grey',eyes:'calm',skin:'fair',color:'#665538',shades:true},
    彭德懷:{hat:'field',jaw:'square',eyes:'fierce',color:'#6b7675',skin:'tan'},
    徐向前:{hat:'field',eyes:'calm',color:'#585e64',glasses:true},
    羅榮桓:{hat:'field',glasses:true,color:'#5d6867'},
    劉少奇:{hat:'part',haircut:'high',glasses:true},
    鄧小平:{hat:'field',fat:true,color:'#666a5c',eyes:'calm'},
    高志航:{hat:'flight',color:'#654837',age:'young'},
    陳誠:{hat:'part',haircut:'high',color:'#575f48'},
    馬占山:{hat:'cap',age:'old',beard:'mustache',skin:'tan',jaw:'square',color:'#3d4544'},
    張靈甫:{hat:'cap',skin:'fair',age:'young',color:'#494f38'},
    奕劻:{beard:'long',eyebrow:5,hair:'white',fat:true},
    載灃:{age:'young',beard:'mustache',skin:'fair',color:'#34466c'},
    宋教仁:{hat:'part',glasses:true,beard:'mustache',skin:'fair'},
    戴季陶:{hat:'part',glasses:true,haircut:'high'},
    嬴稷:{eyebrow:10,tilt:-4}, 魏圉:{fat:true,tilt:4}, 韓然:{eyebrow:4,tilt:-5},
    熊完:{hat:'wing',tilt:-4}, 田建:{eyebrow:5,tilt:5}, 趙丹:{eyebrow:5,tilt:4},
    范增:{hat:'knot',beard:'long',hair:'white'}, 樊噲:{eyebrow:12,fat:true},
    英布:{hat:'helmet',skin:'dark',tilt:4}, 項羽:{eyebrow:12,tilt:-6},
    劉邦:{eyes:'calm',fat:true,skin:'normal'}, 蕭何:{eyebrow:4}, 韓信:{eyebrow:5},
    廖添丁:{hat:'part',age:'young',haircut:'swept',eyes:'calm'},
    莫那魯道:{jaw:'square',eyebrow:11}, 鄭成功:{color:'#204f53',tilt:5},
  };
  // 把勢力色壓暗，當作衣甲的底色
  function mix(hex, k) {
    const v = parseInt(hex.slice(1), 16);
    return '#' + [v >> 16 & 255, v >> 8 & 255, v & 255].map(c => Math.round(c * (1 - k)).toString(16).padStart(2, '0')).join('');
  }
  function design(g) {
    const n = g.name;
    const t = { ...TK.Portrait.traits(g), ...profiles[n] };
    // 日本戰國：武將戴兜或梳月代髻，文臣與公卿戴烏帽子；衣甲用各家的勢力色。個別造型寫在 looks.json
    if (game === 'sengoku') {
      let k = 0;
      for (const c of n) k = k * 31 + c.codePointAt(0) >>> 0;
      const civil = g.pol > g.war && g.int >= g.lead;
      return { ...t, age: t.age === 'old' ? 'mid' : t.age, hair: 'black', skin: 'normal', beard: ['none','mustache','short','none','goatee'][k % 5],
        hat: civil ? 'eboshi' : k % 3 ? 'kabuto' : 'mage', crest: ['horns','sun','crescent','blade'][k % 4],
        color: g.clan ? mix(g.clan, .3) : undefined, ...profiles[n] };
    }
    const is = names => names.split(' ').includes(n);
    const modern = game === 'minguo' || game === 'kangzhan' || g.year >= 1900;
    const court = g.faction === 'qing' && (!modern || is('載灃 奕劻 良弼 載濤 趙爾巽 張人駿 鐵良 端方 趙爾豐'));
    const steppe = ['houjin','jianzhou','chahar','yehe'].includes(g.faction);
    const official = t.robe || g.pol > g.war && g.int > g.lead;
    let hat = t.hat;
    if (game === 'mingmo' && g.faction === 'japan') hat = 'kabuto';
    else if (court || steppe || is('福康安 海蘭察 沈葆楨 唐景崧')) hat = 'qing';
    else if (g.faction === 'seediq' || g.faction === 'paiwan' || is('鐵木瓦力斯 甘仔轄')) hat = 'woven';
    else if (is('馬偕 甘治士 艾斯奇維')) hat = 'part';
    else if (['voc','spain'].includes(g.faction) || n === '卡烏') hat = 'brim';
    else if (g.faction === 'france' || (game === 'taiwan' && g.faction === 'japan')) hat = 'cap';
    else if (modern) hat = official || is('廖添丁 陳其美 宋教仁 戴季陶 蔣渭水') ? 'part' : 'cap';
    else if (game === 'mingmo' && g.faction === 'joseon') hat = g.ruler || official ? 'wing' : 'helmet';
    else if (game === 'mingmo' && t.hat === 'crown') hat = 'wing';
    else if (is('項羽 白起 李舜臣 鄭成功')) hat = 'plume';
    if (is('張良 何斌 韓非 范雎 袁崇煥 陳永華 李斯 藺相如')) hat = 'scholar';
    if (is('秦始皇 嬴稷 嬴政')) hat = 'emperor';
    if (is('劉邦 韓信 李牧 廉頗 鄭芝龍')) t.tilt = -5;
    if (is('李舜臣 袁崇煥')) t.beard = 'long';
    if (is('王翦 廉頗 范增 蕭何 奕劻 左宗棠')) Object.assign(t, { age:'old', hair:'grey' });
    if (is('張良 韓信 項羽 趙括 荊軻 廖添丁 姜紹祖')) Object.assign(t, { beard:'none', age:'young' });
    if (is('樊噲 英布 項羽 廉頗 鰲拜 龍且')) t.jaw = 'square';
    if (modern && g.faction === 'ccp' && hat === 'cap') hat = 'field';
    if (['part','cap','field'].includes(hat)) t.beard = t.age === 'old' ? 'mustache' : 'none';
    return { ...t, hat, ...individual[n] };
  }

  function draw(person) {
    const n = person.name, t = design(person);
    let seed = 2166136261;
    for (const c of n) seed = Math.imul(seed ^ c.codePointAt(0), 16777619);
    const roll = k => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) >>> 8) % k;
    const pick = a => a[roll(a.length)];
    const old = t.age === 'old', young = t.age === 'young', broad = t.jaw === 'square' || t.fat;
    const hat = t.hat, uniform = ['cap','flight','field'].includes(hat), suit = hat === 'part', foreign = hat === 'brim';
    const hime = hat === 'hime', lady = hat === 'wave' || hime, tunic = suit && person.faction === 'ccp';
    const helm = ['plume','helmet','kabuto'].includes(hat);
    const rank = ['crown','emperor','wing'].includes(hat);
    const bronze = t.color || pick(['#704034','#304e60','#345c57','#6e2831','#6b533f','#3b4059','#714731','#4e3b50']);
    const cloth = t.band || bronze;
    const ink = '#251c22', gold = 'url(#gold)', skin = 'url(#skin)', metal = 'url(#metal)', silk = 'url(#silk)';
    const [hair,glint] = ({white:['#aba5a0','#fff8db'],grey:['#49454a','#c8c4b7'],red:['#612716','#c76c39'],brown:['#37201e','#895345']})[t.hair] || ['#1e1c25','#545365'];
    const [hi,mid,low] = ({fair:['#ffedcb','#edb48d','#9c5647'],tan:['#ffd49a','#d78b56','#803a2d'],dark:['#edbc82','#bd7143','#672e2c']})[t.skin] || ['#ffe2b2','#e7a473','#914838'];
    const [sky,fog,ridge] = pick([['#356476','#f6d59d','#384e54'],['#a65538','#ffdf9d','#684235'],['#465464','#f3c886','#324450'],['#58786c','#ffdea5','#394f4e'],['#793e31','#edb774','#50303b']]);
    const flip = roll(2), tilt = t.tilt ?? roll(15) - 7;
    const w = ((broad ? 108 : young ? 91 : 97) + roll(9)) / 100;
    const length = ((young ? 94 : 98) + roll(9)) / 100;
    let out = '';
    const add = s => { out += s; };
    const path = (d, fill, stroke = 'none', width = 1, alpha = 1) =>
      add(`<path d="${d}" fill="${fill}" stroke="${stroke}" stroke-width="${width}" opacity="${alpha}"/>`);
    const line = (d, color, width = 1, alpha = 1) => path(d,'none',color,width,alpha);
    const dot = (x,y,r,c) => add(`<circle cx="${x}" cy="${y}" r="${r}" fill="${c}"/>`);
    const group = (tr,fn) => { add(`<g transform="${tr}">`); fn(); add('</g>'); };
    const grad = (id,colors,x=1,y=1) => {
      add(`<linearGradient id="${id}" x2="${x}" y2="${y}">`);
      colors.forEach((c,i) => add(`<stop offset="${i/(colors.length-1)}" stop-color="${c}"/>`));
      add('</linearGradient>');
    };
    add('<defs>');
    grad('sky',[sky,fog,'#faf1cb'],0);
    grad('skin',[mid,hi,mid,low],'1','.45');
    grad('gold',['#935322','#fff0a8','#cc8133','#ffe293','#89421f']);
    grad('silk',[bronze,'#191821',bronze,'#171621']);
    grad('metal',['#171825','#617176','#293541','#161823','#555564']);
    grad('hair',[hair,glint,hair,hair,glint],1,'.15');
    add('</defs>');
    // 遠山與逆光，邊緣保留亮色讓髮絲和深色盔帽清楚可見。
    path('M0 0H300V375H0Z','url(#sky)');
    dot(flip ? 221 : 79,105,65,'#fff3c9');
    for(let i=0;i<10;i++){
      const x=roll(380)-100,y=25+roll(150);
      path(`M${x} ${y}q22 -7 47 -4q30 -14 68 0l45 3Z`,'#ffebbc','none',0,.35);
    }
    for(let i=0;i<3;i++){
      let d='M-10 275';
      for(let x=-10;x<=315;x+=15) d+='L'+x+' '+(125+i*42+roll(31)+Math.round(27*Math.sin(.039*x+i)));
      path(d+'V375H0Z',ridge,'none',0,.23+i*.18);
    }
    for(let i=0;i<48;i++){
      const x=roll(300),y=roll(317);
      path(`M${x} ${y}l${roll(9)+2} -4l-3 4Z`,'#ffdf90','none',0,.68);
    }
    if(flip) add('<g transform="translate(300 0) scale(-1 1)">');
    if (hime) {
      // 垂髮：從頭頂直落到肩後
      path('M70 120Q52 40 140 30Q232 28 226 120Q236 220 262 330L228 376H60Q34 300 58 214Q72 160 70 120Z',hair,ink,4);
      line('M212 90Q214 210 240 350M224 130Q228 240 252 340',glint,3,.7);
    } else if (lady) {
      path('M66 128C19 48 157 7 209 63C240 80 225 118 235 137C268 171 235 215 205 208L75 197Z',hair,ink,4);
    } else if (!uniform && !suit && !['qing','bald','hood','mage','eboshi'].includes(hat)) {
      path('M90 100Q42 180 88 233L43 286L211 278L264 251Q226 201 227 107Z',hair,ink,3);
      line('M215 134Q234 217 291 209Q247 217 225 178M224 144Q253 206 302 180',hair,2);
    }
    // 肩線、衣褶和甲片。
    path('M-12 386L-5 309Q0 266 81 244L103 212L185 191L210 224Q279 232 309 279V386Z',silk,ink,4);
    path('M99 186L93 243L121 288L199 228L187 143Z',low,ink,3);
    path('M97 224L121 249L172 200L145 255L120 280L91 246Z',mid);
    if((lady && !hime) || tunic || hat==='field' || hat==='qing'){
      const dress = hat==='qing';
      path('M80 204Q146 246 202 199L208 232Q281 244 307 303V381H-6V307Q5 269 74 238Z',silk,ink,3);
      path('M80 204Q146 246 202 199L207 230Q145 277 75 236Z',bronze,ink,3);
      line('M79 207Q145 252 201 202M75 236Q145 277 207 230',dress?gold:ink,3);
      if(lady) {
        line('M122 225L122 253Q208 261 227 342','#b7cec2',3);
        for(let i=0;i<3;i++) group(`translate(${125+34*i} ${242+8*i*i}) rotate(${24*i})`,()=>{
          line('M-13 0Q-20 8 0 0Q20 -8 13 0Q14 5 0 0Q-20 -7 -13 0',gold,2.3);dot(0,0,3,'#fff5d3');
        });
      } else {
        line('M124 226V375M72 243L27 267M209 237L274 251',ink,3);
        for(let j=0;j<4;j++)dot(123,242+35*j,5,dress?gold:ink);
        if(dress)for(let i=0;i<14;i++){
          const a=i*.22;
          dot(141+86*Math.cos(a),241+134*Math.sin(a),8,ink);
          dot(140+86*Math.cos(a),240+134*Math.sin(a),6,gold);
        }
        else path('M164 293L246 283V309L207 322L164 318Z',bronze,ink,3);
      }
    } else if(uniform || suit){
      path('M66 240L93 224L123 264L189 209L218 232L130 347Z',suit?'#f1e5c8':bronze,ink,3);
      if(suit) path('M118 258L132 263L126 277L140 341L101 341L117 275L110 266Z',ink);
      path('M85 220L51 252L65 274L42 281L110 372L127 343ZM199 207L226 224L210 262L237 270L116 375L92 375Z',metal,ink,3);
      if(uniform){
        path('M209 250L277 254L291 269L225 266Z',gold,ink,2);
        for(let i=0;i<3;i++) dot(231+i*16,258+i,4,ink);
        path('M124 265L197 214L204 248L122 296L83 259L88 230Z',bronze,ink,3);
        line('M88 231L124 266L197 215',gold,4);
        dot(124,280,6,gold);
        for(let i=0;i<3;i++)dot(126,310+i*28,6,gold);
      }
    } else {
      path('M87 222L125 284L197 209L215 229L95 375L75 375L109 300L66 242Z','#fbe7bd',ink,3);
      path('M76 224L119 296L100 326L37 253ZM199 198Q157 263 56 375H119L231 232Z',silk,ink,4);
      line('M199 204Q140 298 62 375M72 238L108 301',gold,5);
      for(let i=0;i<9;i++) group(`translate(${199-i*14} ${231+i*17}) rotate(39)`,()=>line('M-6 -6L0 0L6 -6L6 1L0 7L-6 1Z',gold,2));
      if(helm){
        path('M167 281Q196 229 270 253L304 279V375H123Z',metal,ink,3);
        for(let j=0;j<4;j++)group(`translate(${181-j*9} ${273+j*28}) rotate(-7)`,()=>{
          path('M-3 0Q70 -17 162 26L165 51Q78 16 -13 27Z',metal,ink,2);
          line('M-9 22Q76 9 158 48',gold,3);
          for(let i=0;i<6;i++) {dot(i*24,8+i*i,3,gold);line(`M${i*24+9} ${i*i-3}l-3 19`,cloth,5);}
        });
        dot(202,268,21,ink);dot(202,268,18,gold);dot(202,268,12,bronze);dot(202,268,6,gold);
      } else {
        path('M306 272Q236 239 148 368Q234 287 306 272M198 375Q255 300 310 312L220 375M-7 281L70 352L0 328Z',ink,'none',0,.53);
        line('M154 349Q234 255 296 275M23 279L76 334',fog,2,.58);
        if(foreign)path('M60 223Q135 253 240 212L228 258L166 301L122 259L64 273Z','#f5e4c7',ink,2);
      }
    }
    group(`translate(150 150) rotate(${tilt}) scale(${w} ${length}) translate(-150 -150)`, () => {
      const jaw = broad ? 183 : young ? 201 : 193;
      const cheek = broad ? 73 : 81;
      const face = lady ? 'M85 87Q121 56 191 86L205 147C194 189 150 227 123 228Q110 230 101 215Q76 187 78 145L74 125Z'
        : t.fat ? 'M77 89Q125 49 191 86L207 147Q200 226 132 233Q98 234 83 201Q66 178 74 142Z'
        : `M85 91Q121 56 190 86L207 147L189 ${jaw}Q166 219 136 229Q118 236 104 224L${cheek} 181L78 145L74 125Z`;
      path('M202 185Q250 130 203 76Q111 17 73 83Q52 123 85 162Z',hair,ink,3);
      path(face,skin,ink,3);
      // 額骨、眉弓與顴骨的明暗分面。
      path('M76 123L92 90L181 83L200 121L172 104L139 100L120 108L97 104Z',low,'none',0,.53);
      path(`M188 111L204 147L188 ${jaw}L155 215L125 228L103 218L124 218L148 207L154 189L143 170L172 155L180 142Z`,low,'none',0,lady?.25:.55);
      path('M134 159Q150 163 170 151L151 173ZM82 153L103 160L87 166Z',hi,'none',0,.54);
      path('M85 116L99 105L117 109L138 102L162 106L119 116Z',hi,'none',0,.58);
      path('M190 157C207 120 227 143 209 170Q201 188 186 184',mid,ink,2.6);
      path('M195 158Q215 133 205 163Q197 160 200 172L191 178Z',low);
      line('M200 148Q219 135 209 164',hi,2);
      path('M178 95L209 96L215 139Q192 135 182 175L179 135L171 124Z',hair);
      path('M178 108L189 145L194 134L191 148L181 163Z',glint);
      const stern = t.eyes === 'fierce', sly = t.eyes === 'sly';
      const slant = (stern ? -14 : sly ? -6 : 2) + roll(9) - 4;
      const open = lady ? 14 : (young ? 11 : old || sly ? 6 : 8) + roll(4);
      const gaze = roll(6)-4, spacing = roll(6)-2;
      function eye(far) {
        const thick = t.eyebrow || (broad ? 9 : young ? 5 : 6)+roll(4);
        const dy = far ? 143 : 142;
        group(`translate(${far?98-spacing:154+spacing} ${dy}) scale(${far?-.76:1} 1) rotate(${slant})`, () => {
          path('M-22 -14L10 -19L26 -13L12 -10L-16 0Z',low,'none',0,.64);
          path(`M-20 2Q-7 -${open} 18 -3Q7 ${open} -20 2Z`,'#fff2dc','#4c2828',1.4);
          const iris = (far ? -gaze : gaze);
          dot(iris,-.7,open*.48,ink);dot(iris,-.3,open*.36,t.eyeColor || '#794630');dot(iris,-1,open*.26,'#20191a');
          dot(iris+(far?2:-2),-2,1.45,'#fff7d8');
          path(`M-20 2Q-6 -${open+4} 23 -6L15 -1Q4 -${open} -17 3Z`,ink);
          line(`M-17 -4Q-5 -${open+1} 13 -10M-9 8Q5 10 15 4`,'#713733',1.4,.72);
          path(lady ? 'M-22 -16Q5 -32 21 -18Q5 -25 -16 -13Z' : `M-24 -10Q-12 -10 5 -${thick+12}L24 -${thick+9}L14 -${thick+6}L23 -11Q8 -16 -13 -6L-22 -6Z`,hair,ink,1);
          line(`M-18 -10L7 -${thick+10}L17 -${thick+9}`,glint,1.6);
          if(old)line('M14 1L24 4M13 4L22 9M-12 11Q1 16 12 9','#783f34',1.3);
        });
      }
      eye(true);eye(false);
      // 鼻樑稍偏向遠側，保留近側臉頰的光。
      const nose = lady ? 111 : 103 + roll(8) - (broad?5:0);
      path(`M115 132L123 147L${nose} 171L117 176L130 166L135 174L116 181L${nose-3} 174L112 150Z`,low,'none',0,.8);
      line(`M116 145Q115 155 ${nose-2} 171L${nose+4} 176M125 177Q130 172 135 175`,'#64302a',2.1);
      path(`M123 145L${nose+5} 171L119 173L125 165Z`,hi);
      path('M100 194Q115 185 124 190L148 189L125 201L111 201Z',lady?'#af3439':'#b9614c');
      const smile = lady || sly ? 186 : stern ? 195 : 188+roll(6);
      line(`M99 195Q110 192 120 193Q134 193 147 ${smile}`,'#572426',2.6);
      line('M111 197L124 198',hi,1.6);
      path('M109 203L135 201L117 207Z',low);
      if(!young)line('M141 171Q153 178 156 193M102 177L96 188M127 134L129 121','#813830',1.35,.68);
      if(old)line('M93 112Q109 115 132 110L156 109M99 117L119 118M166 178L156 204M95 178L99 169M139 175L151 193',low,1.4);
      if(stern)line('M121 132L117 122M132 132L139 121',low,2);
      if (t.patch){line('M70 112L206 150',ink,4);path('M134 128Q156 120 176 134Q176 158 154 162Q134 156 134 128Z',ink,ink,2);}
      if (n==='毛澤東')dot(135,211,2.5,'#562c20');
      if (uniform || suit) {
        if (t.glasses || t.shades || (!stern && roll(4)===1 && !t.haircut)) {
          line('M79 142L71 136M115 142Q121 137 132 141L136 139M173 138L204 139',ink,3);
          for(const [x,r] of [[98,17],[153,20]])add(`<circle cx="${x}" cy="144" r="${r}" stroke="${ink}" stroke-width="2.6" fill="${t.shades?metal:'#f9ecda'}" fill-opacity="${t.shades?1:.16}"/>`);
        }
      }
      // 覆面：以白布遮住口鼻（大谷吉繼）
      if (t.mask) { path('M78 160Q118 172 200 148L192 196Q168 236 124 236Q92 226 80 190Z',t.cloth||'#efe8d8',ink,3); line('M84 178Q130 192 196 166M92 200Q130 214 184 190','#a4977f',2); }
      const beard = lady || t.mask ? 'none' : t.beard;
      const full = beard==='full', flowing = beard==='long';
      if(full || flowing || beard==='goatee' || beard==='short') {
        const end = flowing ? 280 + roll(38) : full ? 254+roll(17) : beard==='goatee' ? 251 : 237;
        const spread = full ? 31 : flowing ? 14+roll(14) : 10;
        if(full || flowing)path('M79 149Q84 193 104 211L130 216Q176 201 187 157L191 184Q171 227 125 235Q83 225 79 149Z',hair);
        path(`M${114-spread} 205Q103 219 116 210L128 212Q162 211 ${146+spread} 188Q164 223 154 230Q149 ${end-19} 110 ${end-3}L125 ${end-28}Q113 ${end} 85 ${end+5}L94 ${end-8}L${111-spread} ${end-9}Q101 ${end-29} ${114-spread} 205Z`,hair,ink,1.7);
        for(let i=0;i<11;i++){
          const x=102+roll(44), y=end-12-roll(16);
          line(`M${x} ${216+roll(6)}Q${x-4} ${y-8} ${94+Math.round((x-102)*.65)} ${y}`,glint,.7+roll(3)*.48,.75);
        }
      }
      if (beard && beard!=='none') {
        const swept = old || flowing || full, y = swept ? 213 : 196;
        path(`M115 183Q102 180 97 190L89 ${y}L106 193L116 190L122 186Q135 191 146 195L165 ${y}Q158 179 128 181L119 184Z`,hair,ink,1.1);
        line(`M125 185Q146 184 159 ${y-5}M109 185L96 194`,glint,1.8);
      }
      // 盔、冠、幞頭和近代制服帽影響輪廓，避開眉眼。
      if (helm) {
        path('M61 121Q66 53 126 41Q206 27 231 104L249 179L214 202L201 186L225 166L193 109L150 99L99 105Z',metal,ink,4);
        path('M75 100Q77 58 126 46Q96 59 94 95M146 46Q198 57 207 104L179 93Z',bronze);
        line('M68 115Q120 75 220 103M72 105Q116 65 223 96M192 105Q222 138 225 165L212 182',gold,4);
        for(let i=0;i<4;i++)line(`M${207+i*5} ${110+i*15}l29 -4`,gold,2);
        for(let i=0;i<8;i++)dot(69+20*i,93+Math.pow(i-4,2)*.78,3,gold);
        path('M117 109L98 86L118 55L142 84Z',gold,ink,2);
        path('M117 101L107 84L118 68L132 85Z',bronze,ink,2);
        dot(118,84,5,'#fada83');
        if(hat==='kabuto'){
          if(n==='豐臣秀吉')for(let i=-5;i<=5;i++)path(`M113 75L${114+i*18} ${4+i*i*1.2}L124 71Z`,gold,ink,1);
          else if(t.crest==='crescent')path('M118 80Q56 62 62 -4Q82 48 120 50Q164 46 186 -10Q192 58 118 80Z',gold,ink,2.5);
          else if(t.crest==='sun'){dot(120,26,33,ink);dot(120,26,30,gold);dot(120,26,22,'#c8402c');}
          else if(t.crest==='blade')path('M108 78Q104 28 122 -8Q138 28 131 78Z',gold,ink,2.5);
          else if(t.crest==='antler')for(const [m,x] of [[1,96],[-1,146]]){
            const a=`translate(${x} 66) scale(${m} 1)`;
            group(a,()=>{line('M0 0Q-24 -22 -30 -66M-15 -18Q-40 -26 -58 -20M-25 -40Q-46 -50 -54 -72M-28 -54Q-16 -64 -14 -84',ink,12);line('M0 0Q-24 -22 -30 -66M-15 -18Q-40 -26 -58 -20M-25 -40Q-46 -50 -54 -72M-28 -54Q-16 -64 -14 -84','#5d4630',7);});
          }
          else if(t.crest==='fur'){for(let i=0;i<26;i++){const x=70+i*6.2,y=44+Math.pow(i-13,2)*.32;line(`M${x} ${y}Q${x+(i-13)*3} ${y+30} ${x+(i-13)*5.5} ${y+78}`,i%3?'#efe9dc':'#cfc6b4',6);}path('M86 74L118 98L152 72L142 46L118 62L96 46Z','#b8382a',ink,2);}
          else path('M119 85Q36 70 37 12Q57 59 118 62Q199 40 212 4Q206 64 119 85Z',gold,ink,2.5);
          if(!t.crest||t.crest==='horns'||t.crest==='crescent'){dot(118,74,14,gold);dot(118,74,8,ink);}
        } else if(hat==='plume' || roll(3)===1) {
          path('M120 45Q136 1 186 13Q231 22 276 6Q254 22 241 25Q287 31 305 69Q251 44 222 51Q189 51 170 38L179 45Z',n==='韓信'?'#e4dfcb':'#9a2622',ink,2);
          line('M140 38Q155 14 201 24L247 33M171 31Q218 47 266 41','#ffce76',2,.8);
          path('M115 49L119 30L145 29L158 42Z',gold,ink,3);
        }
      } else if(hat==='wave'){
        path('M77 139C47 132 46 93 68 82C67 47 102 31 137 44Q215 17 226 91Q254 116 216 141Q194 125 183 151L171 107Q148 110 130 87C108 116 75 91 77 139Z',hair,ink,3);
        path('M69 109Q64 62 112 65Q167 27 208 72Q166 57 138 78C118 96 87 71 69 109M145 84Q186 65 207 106Q176 90 166 101Z',glint);
        line('M71 112Q78 90 97 91Q121 96 133 77M149 82Q180 103 196 90',glint,3);
        dot(201,182,6,gold);dot(200,184,4,'#fff9dc');
        dot(201,196,7,'#fffbde');
      } else if(hat==='hime'){
        // 中分長髮與兩側鬢髮、金色髮飾
        path('M124 46Q66 50 66 128Q64 190 52 250L80 236Q88 180 82 140Q92 104 124 62Q176 70 196 122Q206 176 204 246L238 262Q222 190 220 126Q212 44 124 46Z',hair,ink,3);
        line('M118 56Q80 72 76 122M134 58Q190 64 206 120M72 150Q72 200 64 236M212 140Q216 200 224 246',glint,2.6);
        path('M186 58L214 40L222 58L240 60L222 76L200 78Z',gold,ink,2);dot(212,60,5,'#c8402c');line('M224 74Q232 92 228 112',gold,2.2);dot(228,115,4,'#fff0c0');
      } else if(hat==='eboshi'){
        // 烏帽子：漆黑、後傾的高帽，額前繫帶
        path('M70 112Q58 62 98 24Q128 -14 176 -6Q214 6 206 52L218 112Q140 78 70 112Z','#17151d',ink,3);
        path('M92 84Q84 48 124 20Q152 2 178 8Q142 24 126 52Q114 72 118 84Z','#3d3a4b','none',0,.75);
        line('M70 108Q140 76 217 108',gold,4);line('M206 104Q214 150 196 196',bronze,4);
      } else if(hat==='hood'){
        // 白頭巾：包住頭與肩，只露出臉
        path('M70 262Q22 160 62 74Q120 2 200 48Q262 104 246 262Q222 240 204 236Q222 176 208 122Q192 88 140 84Q98 86 82 112Q72 160 92 214Z',t.cloth||'#efe8d8',ink,3);
        path('M200 60Q242 112 232 226Q222 160 206 118Q196 84 160 66Q180 56 200 60Z',t.cloth?'#14161c':'#c3b7a3','none',0,.8);
        line('M66 118Q98 62 170 66M60 158Q66 124 78 110M232 150Q244 200 240 244','#a4977f',2.4);
        line('M80 112Q140 72 208 122',bronze,5);
      } else if(hat==='bald'){
        path('M77 132Q58 40 138 34Q226 36 214 134Q204 118 196 112L176 108Q132 96 98 106Q84 116 77 132Z',skin);
        line('M77 130Q58 40 138 34Q226 36 214 134',ink,3);
        path('M96 74Q112 46 146 48Q122 58 112 80Z','#fff1d2','none',0,.7);
        path('M178 92L208 96L214 138Q196 124 178 92Z',hair,'none',0,.35);
      } else if(hat==='mage'){
        // 月代：額頂剃光，兩側梳攏成髻
        path('M66 128Q46 52 112 40Q222 20 218 142L199 140L181 124Q180 100 152 90L122 92L88 102L80 126Z',hair,ink,3);
        path('M92 96Q92 54 140 50Q182 52 180 100Q134 76 92 96Z',skin);
        path('M126 60Q112 24 140 16Q176 10 186 34Q170 30 158 38Q152 50 154 60Z',hair,ink,2.5);
        line('M128 52Q142 46 156 52',gold,4);line('M74 116Q66 76 92 56M206 120Q208 74 178 52',glint,3);
      } else if(hat==='field'){
        path('M64 107L57 74L87 52L121 49L155 34L215 58L225 109L210 138L195 108Z',silk,ink,3);
        path('M66 84Q126 62 220 88L221 105Q130 83 69 109Z',bronze,ink,2);
        path('M50 119Q116 85 188 99L158 110L97 113Z',metal,ink,3);
        line('M90 56L119 68L157 38M74 89Q138 71 211 91',glint,2);
        dot(118,79,5,gold);dot(116,91,5,gold);
      } else if(hat==='flight'){
        path('M70 158Q34 22 144 42Q241 37 230 170L198 207L189 172L182 113L148 96L88 103Z',silk,ink,3);
        line('M72 93L219 82',ink,13);
        for(const x of [92,159]){
          dot(x,81,32,ink);dot(x,81,28,gold);dot(x,81,25,metal);
          line(`M${x-19} 84l17 -21M${x-14} 89l12 -14`,'#fcf7dc',3);
        }
      } else if(hat==='qing' || uniform || foreign){
        if(hat==='qing'){
          path('M45 103Q77 48 133 37Q196 47 244 94Q137 79 45 103Z','#992825',ink,3);
          for(let i=0;i<10;i++)line(`M130 40Q${93+8*i} 59 ${67+17*i} 90`,'#ec8642',2,.8);
          path('M37 83Q128 96 245 67L230 122Q167 91 60 119Z',metal,ink,4);
          line('M48 85Q129 97 242 69',gold,4);
          dot(132,34,14,gold);dot(132,28,10,bronze);dot(129,25,4,'#fff4db');
        } else if(foreign){
          path('M66 91L95 29Q150 17 202 38L216 88Z',silk,ink,3);
          line('M75 71L205 63',gold,10);
          path('M7 94Q66 62 198 78Q248 80 275 50Q280 119 220 123Q160 70 7 100Z',metal,ink,3);
          line('M22 90Q126 60 220 85Q254 84 274 54',gold,3);
          path('M194 74Q221 -12 288 8L256 19L267 24Q217 44 194 74Z','#f6dca5',ink,1.4);
        } else {
          path('M68 95L44 67Q103 21 218 45L245 63L212 111Z',silk,ink,4);
          path('M64 88Q112 60 213 79L214 111Q126 89 64 109Z',bronze,ink,3);
          path('M43 119L67 99Q118 78 177 98L135 108L60 123Z',ink,ink,3);
          line('M47 117Q100 88 174 100M67 86Q121 61 212 80',gold,3);
          dot(113,83,12,gold); dot(113,83,7,ink); dot(113,83,4,'#ecc06c');
        }
      } else {
        path('M65 129Q38 55 111 43Q231 8 220 144L199 142L181 127Q178 102 153 91L124 95L107 91L85 100L79 126Z',hair,ink,3);
        for(let j=0;j<6;j++)line(`M${75+j*17} ${93-j%2*6}q${j*6-18} -26 ${39-j*2} -42`,glint,2,.74);
        if(hat==='headband' || hat==='woven'){
          path('M198 104Q247 67 304 99L247 93L282 128Q238 123 221 109Z',cloth,ink,3);
          path('M61 90Q129 68 221 90L215 120Q146 93 65 113Z',cloth,ink,3);
          line('M69 106Q124 88 208 103M66 95Q138 78 207 93',fog,2,.65);
          if(hat==='woven')for(let j=0;j<10;j++)path(`M${70+15*j} ${93+(j-4)**2*.32}l6 -6l6 6l-6 6Z`,'#f9e3c9');
          else path('M103 60Q86 101 102 125Q103 94 136 67L97 90Z',hair);
        } else if(rank || hat==='scholar') {
          const high = hat==='emperor', wing = hat==='wing', scholar=hat==='scholar';
          if (wing)path('M73 94L3 68L0 48L93 65L205 59L303 43L299 60L206 88Z',metal,ink,3);
          path(scholar ? 'M54 122L62 41Q106 13 188 31L224 110Q149 78 54 122Z' :
            wing ? 'M66 108L74 48Q78 6 191 22L219 104Z':'M85 87L96 45L174 37L197 83Z',silk,ink,3);
          if(high){
            path('M30 36L146 11L253 37L130 61L32 45Z',metal,ink,3);
            line('M32 40L130 57L252 35',gold,5);
            for(const x of [38,51,64,202,215,228,241]){
              const y=47-Math.abs(128-x)*.07;
              line(`M${x} ${y}v75`,gold,1.6);
              for(let i=1;i<=7;i++)dot(x,y+i*11,3.2,i%2?'#ffde86':'#d6dec1');
            }
          } else if(!wing && !scholar) {
            path('M105 57L86 14L129 36L156 6L165 45L198 17L184 54Z',gold,ink,2.5);
            line('M66 59L218 40',gold,6);dot(216,40,7,gold);
          } else line('M88 88L89 40M114 85L119 34M157 83L155 36M191 88L181 46',glint,4);
          path('M62 88Q115 61 214 78L214 103Q134 85 62 111Z',metal,ink,3);
          line('M65 90Q135 62 211 81M64 106Q137 82 211 99',gold,2.5);
          path('M94 92L117 60L144 86L120 105Z',gold,ink,2);
          dot(119,83,10,bronze);dot(116,79,4,'#f9d598');
        } else {
          const cut = t.haircut || pick(['swept','high','part']);
          if(!suit)path('M97 51Q83 8 150 9Q197 12 183 52Z',hair,ink,3);
          if(cut==='high'){
            path('M74 130L80 89Q113 53 165 72L181 117L175 101L134 109L97 105Z',skin);
            path('M73 125Q63 49 134 54Q98 64 90 86Z',hair);
            line('M141 62Q180 64 196 101M155 58Q182 59 208 106',glint,3);
          } else if(cut==='swept'){
            path('M64 118Q53 75 77 53Q64 71 89 48Q144 3 211 64Q181 48 153 62Q127 82 94 79L112 74Q75 84 64 118Z',hair,ink,2);
            line('M72 83Q142 13 191 55M113 70Q168 25 208 75',glint,3);
          } else {
            path('M63 127Q30 73 105 41Q166 13 210 75Q150 44 122 84L132 72Q76 91 70 137Z',hair,ink,2);
            line('M63 92Q80 51 137 41M77 82Q125 32 183 61',glint,3);
          }
        }
      }
    });
    if (flip) add('</g>');
    return out;
  }

  // 同名人物共用底稿，縮圖取臉部與冠帽。延後到首次顯示才組合圖像。
  for (const [name, person] of roster) {
    if (files[name]) continue;
    let scene;
    for (const head of [true,false]) {
      const key = head ? name + '_head' : name;
      if (files[key]) continue;
      Object.defineProperty(files, key, { enumerable:true, configurable:true, get() {
        scene ||= draw(person);
        const size = head ? 'width="256" height="256" viewBox="28 15 244 244"' : 'width="480" height="600" viewBox="0 0 300 375"';
        const svg = `<svg xmlns="http://www.w3.org/2000/svg" ${size} stroke-linejoin="round" stroke-linecap="round">${scene}</svg>`;
        const value = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
        Object.defineProperty(files, key, { enumerable:true, value, configurable:true });
        return value;
      } });
    }
  }
})(globalThis.TK, "sengoku", {
  "織田信長": {
    "hat": "kabuto",
    "crest": "blade",
    "beard": "mustache",
    "eyes": "fierce",
    "skin": "fair",
    "eyebrow": 6,
    "tilt": -6
  },
  "羽柴秀吉": {
    "hat": "mage",
    "beard": "mustache",
    "eyes": "sly",
    "skin": "tan",
    "age": "young",
    "tilt": 5
  },
  "柴田勝家": {
    "hat": "kabuto",
    "crest": "horns",
    "beard": "full",
    "eyes": "fierce",
    "jaw": "square",
    "skin": "tan",
    "eyebrow": 12
  },
  "丹羽長秀": {
    "hat": "mage",
    "beard": "mustache",
    "eyes": "calm"
  },
  "前田利家": {
    "hat": "kabuto",
    "crest": "blade",
    "beard": "none",
    "eyes": "fierce",
    "age": "young"
  },
  "佐久間信盛": {
    "hat": "mage",
    "beard": "short",
    "eyes": "sly",
    "fat": true
  },
  "瀧川一益": {
    "hat": "mage",
    "beard": "goatee",
    "eyes": "sly",
    "skin": "tan"
  },
  "德川家康": {
    "hat": "kabuto",
    "crest": "horns",
    "beard": "none",
    "eyes": "calm",
    "fat": true,
    "age": "young"
  },
  "本多忠勝": {
    "hat": "kabuto",
    "crest": "antler",
    "beard": "none",
    "eyes": "fierce",
    "jaw": "square",
    "color": "#26262e",
    "age": "young"
  },
  "酒井忠次": {
    "hat": "mage",
    "beard": "short",
    "eyes": "calm"
  },
  "石川數正": {
    "hat": "eboshi",
    "beard": "mustache",
    "eyes": "calm"
  },
  "服部半藏": {
    "hat": "hood",
    "cloth": "#30343f",
    "beard": "none",
    "eyes": "sly",
    "color": "#2a2e38"
  },
  "今川義元": {
    "hat": "eboshi",
    "beard": "mustache",
    "eyes": "calm",
    "skin": "fair",
    "fat": true,
    "eyebrow": 4
  },
  "今川氏真": {
    "hat": "eboshi",
    "beard": "none",
    "eyes": "calm",
    "skin": "fair",
    "age": "young"
  },
  "岡部元信": {
    "hat": "kabuto",
    "crest": "sun",
    "beard": "short",
    "eyes": "fierce"
  },
  "武田信玄": {
    "hat": "kabuto",
    "crest": "fur",
    "beard": "full",
    "eyes": "fierce",
    "jaw": "square",
    "fat": true,
    "eyebrow": 11
  },
  "山縣昌景": {
    "hat": "kabuto",
    "crest": "horns",
    "beard": "mustache",
    "eyes": "fierce",
    "color": "#a51f1b"
  },
  "馬場信春": {
    "hat": "kabuto",
    "crest": "sun",
    "beard": "short",
    "eyes": "calm",
    "hair": "grey"
  },
  "高坂昌信": {
    "hat": "kabuto",
    "crest": "crescent",
    "beard": "none",
    "eyes": "calm",
    "skin": "fair",
    "age": "young"
  },
  "內藤昌豐": {
    "hat": "mage",
    "beard": "short",
    "eyes": "calm"
  },
  "山本勘助": {
    "hat": "bald",
    "beard": "goatee",
    "eyes": "sly",
    "skin": "tan",
    "hair": "grey",
    "age": "old",
    "patch": true
  },
  "真田幸隆": {
    "hat": "mage",
    "beard": "mustache",
    "eyes": "sly",
    "hair": "grey"
  },
  "上杉謙信": {
    "hat": "hood",
    "beard": "none",
    "eyes": "fierce",
    "skin": "fair",
    "eyebrow": 6
  },
  "宇佐美定滿": {
    "hat": "eboshi",
    "beard": "long",
    "eyes": "sly",
    "hair": "white",
    "age": "old"
  },
  "柿崎景家": {
    "hat": "kabuto",
    "crest": "horns",
    "beard": "full",
    "eyes": "fierce",
    "skin": "tan",
    "color": "#2b2b33"
  },
  "直江景綱": {
    "hat": "eboshi",
    "beard": "short",
    "eyes": "calm",
    "hair": "grey"
  },
  "長野業正": {
    "hat": "kabuto",
    "crest": "sun",
    "beard": "long",
    "eyes": "fierce",
    "hair": "white",
    "age": "old"
  },
  "上泉信綱": {
    "hat": "mage",
    "beard": "goatee",
    "eyes": "calm",
    "hair": "grey",
    "color": "#4a5a50"
  },
  "北條氏康": {
    "hat": "kabuto",
    "crest": "crescent",
    "beard": "short",
    "eyes": "calm",
    "jaw": "square"
  },
  "北條綱成": {
    "hat": "kabuto",
    "crest": "sun",
    "beard": "full",
    "eyes": "fierce",
    "color": "#b98a1c"
  },
  "北條幻庵": {
    "hat": "bald",
    "beard": "long",
    "eyes": "calm",
    "hair": "white",
    "age": "old"
  },
  "北條氏政": {
    "hat": "eboshi",
    "beard": "mustache",
    "eyes": "calm"
  },
  "齋藤義龍": {
    "hat": "kabuto",
    "crest": "blade",
    "beard": "mustache",
    "eyes": "fierce",
    "jaw": "square",
    "fat": true
  },
  "齋藤龍興": {
    "hat": "eboshi",
    "beard": "none",
    "eyes": "sly",
    "age": "young"
  },
  "竹中半兵衛": {
    "hat": "mage",
    "beard": "none",
    "eyes": "calm",
    "skin": "fair",
    "age": "young",
    "color": "#4d6a86"
  },
  "稻葉一鐵": {
    "hat": "mage",
    "beard": "full",
    "eyes": "fierce",
    "hair": "grey"
  },
  "淺井長政": {
    "hat": "kabuto",
    "crest": "horns",
    "beard": "none",
    "eyes": "calm",
    "skin": "fair",
    "age": "young"
  },
  "朝倉義景": {
    "hat": "eboshi",
    "beard": "mustache",
    "eyes": "sly",
    "skin": "fair"
  },
  "真柄直隆": {
    "hat": "mage",
    "beard": "full",
    "eyes": "fierce",
    "skin": "tan",
    "jaw": "square",
    "fat": true
  },
  "足利義輝": {
    "hat": "eboshi",
    "beard": "mustache",
    "eyes": "fierce",
    "jaw": "square"
  },
  "足利義昭": {
    "hat": "bald",
    "beard": "none",
    "eyes": "sly",
    "color": "#6b4a6b"
  },
  "細川藤孝": {
    "hat": "eboshi",
    "beard": "short",
    "eyes": "calm"
  },
  "三好長慶": {
    "hat": "eboshi",
    "beard": "goatee",
    "eyes": "calm"
  },
  "松永久秀": {
    "hat": "mage",
    "beard": "long",
    "eyes": "sly",
    "hair": "grey",
    "age": "old",
    "color": "#3a3a34"
  },
  "十河一存": {
    "hat": "mage",
    "beard": "short",
    "eyes": "fierce",
    "skin": "tan"
  },
  "本願寺顯如": {
    "hat": "bald",
    "beard": "none",
    "eyes": "calm",
    "skin": "fair",
    "color": "#7a4a24"
  },
  "下間賴廉": {
    "hat": "hood",
    "beard": "short",
    "eyes": "fierce",
    "jaw": "square"
  },
  "雜賀孫市": {
    "hat": "mage",
    "beard": "goatee",
    "eyes": "sly",
    "skin": "tan",
    "color": "#2f4a5a"
  },
  "毛利元就": {
    "hat": "eboshi",
    "beard": "long",
    "eyes": "sly",
    "hair": "white",
    "age": "old"
  },
  "毛利隆元": {
    "hat": "eboshi",
    "beard": "none",
    "eyes": "calm"
  },
  "吉川元春": {
    "hat": "kabuto",
    "crest": "horns",
    "beard": "short",
    "eyes": "fierce",
    "jaw": "square"
  },
  "小早川隆景": {
    "hat": "mage",
    "beard": "none",
    "eyes": "calm",
    "skin": "fair"
  },
  "尼子晴久": {
    "hat": "kabuto",
    "crest": "sun",
    "beard": "short",
    "eyes": "fierce"
  },
  "山中鹿介": {
    "hat": "kabuto",
    "crest": "crescent",
    "beard": "none",
    "eyes": "fierce",
    "age": "young"
  },
  "長宗我部元親": {
    "hat": "kabuto",
    "crest": "horns",
    "beard": "none",
    "eyes": "calm",
    "skin": "fair",
    "age": "young"
  },
  "大友宗麟": {
    "hat": "bald",
    "beard": "goatee",
    "eyes": "sly",
    "fat": true
  },
  "立花道雪": {
    "hat": "hood",
    "beard": "long",
    "eyes": "fierce",
    "hair": "grey",
    "jaw": "square"
  },
  "龍造寺隆信": {
    "hat": "mage",
    "beard": "full",
    "eyes": "fierce",
    "fat": true,
    "skin": "tan"
  },
  "鍋島直茂": {
    "hat": "kabuto",
    "crest": "sun",
    "beard": "none",
    "eyes": "sly",
    "age": "young"
  },
  "島津貴久": {
    "hat": "eboshi",
    "beard": "short",
    "eyes": "calm",
    "hair": "grey"
  },
  "島津義久": {
    "hat": "eboshi",
    "beard": "mustache",
    "eyes": "calm"
  },
  "島津義弘": {
    "hat": "kabuto",
    "crest": "horns",
    "beard": "mustache",
    "eyes": "fierce",
    "skin": "tan",
    "jaw": "square"
  },
  "島津歲久": {
    "hat": "mage",
    "beard": "mustache",
    "eyes": "sly"
  },
  "島津家久": {
    "hat": "kabuto",
    "crest": "blade",
    "beard": "none",
    "eyes": "fierce",
    "age": "young"
  },
  "佐竹義重": {
    "hat": "kabuto",
    "crest": "blade",
    "beard": "none",
    "eyes": "fierce",
    "age": "young"
  },
  "蘆名盛氏": {
    "hat": "bald",
    "beard": "short",
    "eyes": "calm"
  },
  "伊達輝宗": {
    "hat": "mage",
    "beard": "none",
    "eyes": "calm",
    "age": "young"
  },
  "明智光秀": {
    "hat": "mage",
    "beard": "none",
    "eyes": "calm",
    "skin": "fair",
    "color": "#3f5f8a"
  },
  "黑田官兵衛": {
    "hat": "mage",
    "beard": "none",
    "eyes": "sly",
    "age": "young",
    "color": "#33333c"
  },
  "島左近": {
    "hat": "kabuto",
    "crest": "crescent",
    "beard": "mustache",
    "eyes": "fierce",
    "jaw": "square",
    "color": "#56442e"
  },
  "千利休": {
    "hat": "bald",
    "beard": "none",
    "eyes": "calm",
    "age": "old",
    "hair": "grey",
    "color": "#2e332c"
  },
  "森可成": {
    "hat": "kabuto",
    "crest": "blade",
    "beard": "short",
    "eyes": "fierce",
    "jaw": "square"
  },
  "榊原康政": {
    "hat": "kabuto",
    "crest": "sun",
    "beard": "mustache",
    "eyes": "calm",
    "age": "young"
  },
  "鳥居元忠": {
    "hat": "mage",
    "beard": "short",
    "eyes": "fierce",
    "hair": "grey",
    "jaw": "square"
  },
  "武田勝賴": {
    "hat": "kabuto",
    "crest": "horns",
    "beard": "none",
    "eyes": "fierce",
    "age": "young"
  },
  "真田昌幸": {
    "hat": "mage",
    "beard": "mustache",
    "eyes": "sly",
    "color": "#7a2a26",
    "skin": "tan"
  },
  "上杉景勝": {
    "hat": "kabuto",
    "crest": "sun",
    "beard": "mustache",
    "eyes": "fierce",
    "jaw": "square"
  },
  "上杉景虎": {
    "hat": "mage",
    "beard": "none",
    "eyes": "calm",
    "skin": "fair",
    "age": "young"
  },
  "篠原長房": {
    "hat": "mage",
    "beard": "mustache",
    "eyes": "calm"
  },
  "十河存保": {
    "hat": "kabuto",
    "crest": "blade",
    "beard": "none",
    "eyes": "calm",
    "age": "young"
  },
  "毛利輝元": {
    "hat": "eboshi",
    "beard": "mustache",
    "eyes": "calm",
    "fat": true
  },
  "清水宗治": {
    "hat": "mage",
    "beard": "short",
    "eyes": "calm",
    "color": "#4b5a4a"
  },
  "高橋紹運": {
    "hat": "kabuto",
    "crest": "crescent",
    "beard": "short",
    "eyes": "calm",
    "jaw": "square"
  },
  "前田慶次": {
    "hat": "mage",
    "beard": "none",
    "eyes": "sly",
    "color": "#b3322c",
    "eyebrow": 9,
    "age": "young"
  },
  "蒲生氏鄉": {
    "hat": "kabuto",
    "crest": "blade",
    "beard": "none",
    "eyes": "calm",
    "skin": "fair",
    "color": "#8f98a0",
    "age": "young"
  },
  "織田信忠": {
    "hat": "kabuto",
    "crest": "crescent",
    "beard": "none",
    "eyes": "fierce",
    "skin": "fair",
    "age": "young"
  },
  "池田恆興": {
    "hat": "mage",
    "beard": "short",
    "eyes": "fierce"
  },
  "織田信雄": {
    "hat": "eboshi",
    "beard": "none",
    "eyes": "sly",
    "age": "young"
  },
  "織田信孝": {
    "hat": "kabuto",
    "crest": "sun",
    "beard": "none",
    "eyes": "fierce",
    "age": "young"
  },
  "九鬼嘉隆": {
    "hat": "mage",
    "beard": "full",
    "eyes": "fierce",
    "skin": "dark",
    "color": "#1f4457"
  },
  "細川忠興": {
    "hat": "kabuto",
    "crest": "blade",
    "beard": "none",
    "eyes": "fierce",
    "skin": "fair",
    "color": "#4a4452",
    "age": "young"
  },
  "筒井順慶": {
    "hat": "bald",
    "beard": "none",
    "eyes": "calm"
  },
  "森長可": {
    "hat": "kabuto",
    "crest": "horns",
    "beard": "none",
    "eyes": "fierce",
    "skin": "fair",
    "color": "#2f2a35",
    "eyebrow": 9,
    "age": "young"
  },
  "明智秀滿": {
    "hat": "mage",
    "beard": "none",
    "eyes": "fierce",
    "age": "young"
  },
  "齋藤利三": {
    "hat": "kabuto",
    "crest": "crescent",
    "beard": "short",
    "eyes": "calm",
    "hair": "grey"
  },
  "羽柴秀長": {
    "hat": "mage",
    "beard": "none",
    "eyes": "calm",
    "fat": true,
    "skin": "fair"
  },
  "加藤清正": {
    "hat": "kabuto",
    "crest": "sun",
    "beard": "full",
    "eyes": "fierce",
    "jaw": "square",
    "color": "#3d4b74",
    "eyebrow": 11
  },
  "福島正則": {
    "hat": "kabuto",
    "crest": "horns",
    "beard": "mustache",
    "eyes": "fierce",
    "fat": true,
    "skin": "tan",
    "eyebrow": 12
  },
  "石田三成": {
    "hat": "mage",
    "beard": "none",
    "eyes": "calm",
    "skin": "fair",
    "color": "#a86a2c",
    "eyebrow": 5,
    "age": "young"
  },
  "大谷吉繼": {
    "hat": "hood",
    "beard": "none",
    "eyes": "calm",
    "skin": "fair",
    "mask": true,
    "cloth": "#f1ece0",
    "color": "#5a5668"
  },
  "佐久間盛政": {
    "hat": "kabuto",
    "crest": "horns",
    "beard": "full",
    "eyes": "fierce",
    "jaw": "square",
    "skin": "tan"
  },
  "佐佐成政": {
    "hat": "kabuto",
    "crest": "crescent",
    "beard": "mustache",
    "eyes": "fierce",
    "color": "#22242c"
  },
  "井伊直政": {
    "hat": "kabuto",
    "crest": "horns",
    "beard": "none",
    "eyes": "fierce",
    "skin": "fair",
    "color": "#b5231c",
    "age": "young"
  },
  "本多正信": {
    "hat": "mage",
    "beard": "goatee",
    "eyes": "sly",
    "hair": "grey",
    "age": "old"
  },
  "北條氏直": {
    "hat": "eboshi",
    "beard": "none",
    "eyes": "calm",
    "skin": "fair",
    "age": "young"
  },
  "直江兼續": {
    "hat": "kabuto",
    "crest": "sun",
    "beard": "none",
    "eyes": "calm",
    "skin": "fair",
    "color": "#2c4d5c",
    "age": "young"
  },
  "安國寺惠瓊": {
    "hat": "bald",
    "beard": "none",
    "eyes": "sly",
    "fat": true,
    "color": "#5c4a2a"
  },
  "長宗我部信親": {
    "hat": "kabuto",
    "crest": "blade",
    "beard": "none",
    "eyes": "calm",
    "jaw": "square",
    "age": "young"
  },
  "大友義統": {
    "hat": "eboshi",
    "beard": "mustache",
    "eyes": "sly"
  },
  "立花宗茂": {
    "hat": "kabuto",
    "crest": "sun",
    "beard": "none",
    "eyes": "calm",
    "color": "#2f3f63",
    "age": "young"
  },
  "蘆名盛隆": {
    "hat": "eboshi",
    "beard": "none",
    "eyes": "calm",
    "skin": "fair",
    "age": "young"
  },
  "伊達政宗": {
    "hat": "kabuto",
    "crest": "crescent",
    "beard": "none",
    "eyes": "fierce",
    "color": "#20222b",
    "patch": true,
    "age": "young"
  },
  "片倉景綱": {
    "hat": "mage",
    "beard": "none",
    "eyes": "calm",
    "color": "#36506a",
    "age": "young"
  },
  "伊達成實": {
    "hat": "kabuto",
    "crest": "fur",
    "beard": "none",
    "eyes": "fierce",
    "age": "young"
  },
  "藤堂高虎": {
    "hat": "mage",
    "beard": "short",
    "eyes": "sly",
    "jaw": "square",
    "skin": "tan"
  },
  "德川秀忠": {
    "hat": "eboshi",
    "beard": "mustache",
    "eyes": "calm",
    "skin": "fair",
    "age": "young"
  },
  "真田信之": {
    "hat": "kabuto",
    "crest": "sun",
    "beard": "mustache",
    "eyes": "calm"
  },
  "黑田長政": {
    "hat": "kabuto",
    "crest": "horns",
    "beard": "mustache",
    "eyes": "fierce",
    "color": "#2a2a30"
  },
  "田中吉政": {
    "hat": "mage",
    "beard": "mustache",
    "eyes": "calm"
  },
  "前田利長": {
    "hat": "kabuto",
    "crest": "sun",
    "beard": "mustache",
    "eyes": "calm",
    "fat": true
  },
  "堀秀治": {
    "hat": "eboshi",
    "beard": "none",
    "eyes": "calm",
    "age": "young"
  },
  "堀直政": {
    "hat": "mage",
    "beard": "short",
    "eyes": "fierce",
    "hair": "grey"
  },
  "蜂須賀家政": {
    "hat": "mage",
    "beard": "mustache",
    "eyes": "sly"
  },
  "小西行長": {
    "hat": "kabuto",
    "crest": "blade",
    "beard": "goatee",
    "eyes": "calm",
    "color": "#6d6a72"
  },
  "織田秀信": {
    "hat": "eboshi",
    "beard": "none",
    "eyes": "calm",
    "skin": "fair",
    "color": "#7c2f55",
    "age": "young"
  },
  "豐臣秀賴": {
    "hat": "eboshi",
    "beard": "none",
    "eyes": "calm",
    "skin": "fair",
    "color": "#6b3f86",
    "age": "young"
  },
  "淀殿": {
    "hat": "hime",
    "beard": "none",
    "eyes": "calm",
    "skin": "fair",
    "color": "#8f2f56",
    "age": "young"
  },
  "增田長盛": {
    "hat": "eboshi",
    "beard": "short",
    "eyes": "sly"
  },
  "長束正家": {
    "hat": "mage",
    "beard": "none",
    "eyes": "calm",
    "skin": "fair"
  },
  "小早川秀秋": {
    "hat": "kabuto",
    "crest": "sun",
    "beard": "none",
    "eyes": "sly",
    "skin": "fair",
    "color": "#a5273a",
    "age": "young"
  },
  "宇喜多秀家": {
    "hat": "kabuto",
    "crest": "horns",
    "beard": "none",
    "eyes": "calm",
    "skin": "fair",
    "color": "#2f3a6b",
    "age": "young"
  },
  "明石全登": {
    "hat": "mage",
    "beard": "goatee",
    "eyes": "calm",
    "color": "#56606e"
  },
  "吉川廣家": {
    "hat": "kabuto",
    "crest": "crescent",
    "beard": "mustache",
    "eyes": "sly"
  },
  "長宗我部盛親": {
    "hat": "kabuto",
    "crest": "horns",
    "beard": "mustache",
    "eyes": "fierce",
    "skin": "tan"
  },
  "島津豐久": {
    "hat": "kabuto",
    "crest": "blade",
    "beard": "none",
    "eyes": "fierce",
    "skin": "tan",
    "age": "young"
  },
  "真田信繁": {
    "hat": "kabuto",
    "crest": "antler",
    "beard": "none",
    "eyes": "calm",
    "skin": "fair",
    "color": "#b0201a",
    "age": "young"
  },
  "朝比奈泰朝": {
    "hat": "kabuto",
    "crest": "sun",
    "beard": "short",
    "eyes": "fierce"
  },
  "武田義信": {
    "hat": "kabuto",
    "crest": "blade",
    "beard": "none",
    "eyes": "fierce",
    "age": "young"
  },
  "甘粕景持": {
    "hat": "kabuto",
    "crest": "crescent",
    "beard": "short",
    "eyes": "calm"
  },
  "北條氏照": {
    "hat": "kabuto",
    "crest": "blade",
    "beard": "mustache",
    "eyes": "fierce"
  },
  "磯野員昌": {
    "hat": "kabuto",
    "crest": "horns",
    "beard": "full",
    "eyes": "fierce",
    "skin": "tan"
  },
  "遠藤直經": {
    "hat": "mage",
    "beard": "short",
    "eyes": "sly",
    "skin": "tan"
  },
  "淺井久政": {
    "hat": "bald",
    "beard": "mustache",
    "eyes": "calm",
    "hair": "grey"
  },
  "朝倉景鏡": {
    "hat": "eboshi",
    "beard": "goatee",
    "eyes": "sly"
  },
  "鬼庭良直": {
    "hat": "mage",
    "beard": "long",
    "eyes": "fierce",
    "hair": "white",
    "age": "old"
  },
  "伊達晴宗": {
    "hat": "eboshi",
    "beard": "short",
    "eyes": "calm",
    "hair": "grey"
  },
  "三好義繼": {
    "hat": "eboshi",
    "beard": "none",
    "eyes": "fierce",
    "age": "young"
  },
  "三好長逸": {
    "hat": "bald",
    "beard": "goatee",
    "eyes": "sly"
  },
  "蒲生賢秀": {
    "hat": "mage",
    "beard": "mustache",
    "eyes": "calm"
  }
});
