/**
 * JRA出馬表 テキスト罫線表変換ツール
 * Author: Suuri Repertory (Commit Hash: dff57054de7c)
 * Version: v0.1.0 | SPDX-License-Identifier: MIT
 */
const APP_VERSION = "v0.1.0";

window.addEventListener('DOMContentLoaded', function() {
  const MAX_HORSES = 36; // 特別登録（出馬投票前仕様）に対応するため36頭に拡張
  const DEFAULT_HORSES = 18;
  const EXTENDED_HORSES = 36;
  var currentTableRows = DEFAULT_HORSES;

  // バージョン番号表示の更新
  const verEl = document.getElementById('versionDisplay');
  if (verEl) {
    const dVer = (typeof DICT_VERSION !== 'undefined') ? DICT_VERSION : "unknown";
    verEl.textContent = `System: ${APP_VERSION} / Dict: ${dVer}`;
  }

  const CUSHION_COLS = [
    "waku", "uma", "shokin", "blinker", "marugai", "maruchi",
    "bamei", "seirei", "kinryo", "kishu", "shozoku", "chokyoshi",
    "zensodate", "zensorace", "zensodist", "zensochaku", "fanrank"
  ];

  const btnCheck       = document.getElementById('checkButton');
  const btnApplyCush   = document.getElementById('applyCushionButton');
  const btnClearCush   = document.getElementById('clearCushionButton');
  const btnExec        = document.getElementById('execButton');
  const btnCopyPc      = document.getElementById('copyPcButton');
  const btnCopyMobile  = document.getElementById('copyMobileButton');
  const origEl         = document.getElementById('original');
  const chkGp          = document.getElementById('chk_gp');
  const chkPre         = document.getElementById('chk_pre');
  const chkAutoComp    = document.getElementById('chk_auto_compress');

  // 抽出データ表の初期化
  initCushionTable();

  // オプション仕様チェックボックス（併用可能）
  if (chkGp) chkGp.addEventListener('change', updateModeClasses);
  if (chkPre) chkPre.addEventListener('change', updateModeClasses);
  if (chkAutoComp) chkAutoComp.addEventListener('change', execNew);

  if (btnCheck) {
    const newCheck = btnCheck.cloneNode(true);
    btnCheck.parentNode.replaceChild(newCheck, btnCheck);
    newCheck.addEventListener('click', onClickNew);
  }
  if (btnApplyCush) {
    btnApplyCush.addEventListener('click', () => {
      applyCushionToPlanned();
      execNew();
    });
  }
  if (btnClearCush) {
    btnClearCush.addEventListener('click', () => {
      fillCushionTable([]);
    });
  }
  if (btnExec) {
    const newExec = btnExec.cloneNode(true);
    btnExec.parentNode.replaceChild(newExec, btnExec);
    newExec.addEventListener('click', execNew);
  }
  if (btnCopyPc) {
    btnCopyPc.addEventListener('click', () => copyElementText('final_output', btnCopyPc));
  }
  if (btnCopyMobile) {
    btnCopyMobile.addEventListener('click', () => copyElementText('final_output_mobile', btnCopyMobile));
  }

  // ==========================================================================
  // JaneStyle向け CRLFコピー処理
  // ==========================================================================
  function copyElementText(elementId, buttonEl) {
    const crlfText = buildCopyTextFromElement(elementId);
    if (!crlfText) return;

    navigator.clipboard.writeText(crlfText).then(() => {
      const orig = buttonEl.value;
      buttonEl.value = "コピー完了！";
      setTimeout(() => { buttonEl.value = orig; }, 1500);
    });
  }

  // 1pt〜240ptの事前計算キャッシュ
  const blank_cache = {};
  if (typeof get_blank_string === 'function') {
    for (let pt = 0; pt <= 240; pt++) {
      blank_cache[pt] = get_blank_string(pt);
    }
  }

  // ==========================================================================
  // 抽出データ一覧（変換前） 構築・読み書き
  // ==========================================================================
  function initCushionTable(rowCount) {
    const tbody = document.getElementById('cushionTbody');
    if (!tbody) return;
    currentTableRows = rowCount || DEFAULT_HORSES;
    tbody.innerHTML = "";
    for (let r = 0; r < currentTableRows; r++) {
      const tr = document.createElement('tr');
      CUSHION_COLS.forEach(col => {
        const td = document.createElement('td');
        if (col === "waku" || col === "uma") td.className = "col-normal-waku";
        if (col === "shokin") td.className = "col-pre";
        if (col === "fanrank") td.className = "col-gp";

        const inp = document.createElement('input');
        inp.type = "text";
        inp.dataset.row = r;
        inp.dataset.col = col;
        td.appendChild(inp);
        tr.appendChild(td);
      });
      tbody.appendChild(tr);
    }
  }

  function updateModeClasses() {
    const isGp = !!(chkGp && chkGp.checked);
    const isPre = !!(chkPre && chkPre.checked);
    document.body.classList.toggle("is-gp", isGp);
    document.body.classList.toggle("is-pre", isPre);

    const saved = readCushionTable();
    if (isPre && currentTableRows < EXTENDED_HORSES) {
      // 出馬投票前仕様ON：36行に拡張
      initCushionTable(EXTENDED_HORSES);
      fillCushionTable(saved);
    } else if (!isPre && saved.length <= DEFAULT_HORSES && currentTableRows > DEFAULT_HORSES) {
      // 出馬投票前仕様OFF（かつ18頭以下）：18行に戻す
      initCushionTable(DEFAULT_HORSES);
      fillCushionTable(saved);
    }
    execNew();
  }

  function fillCushionTable(horses) {
    if (horses.length > currentTableRows) initCushionTable(EXTENDED_HORSES); 
    const tbody = document.getElementById('cushionTbody');
    if (!tbody) return;
    tbody.querySelectorAll('input').forEach(inp => { inp.value = ""; });

    horses.slice(0, MAX_HORSES).forEach((h, idx) => {
      CUSHION_COLS.forEach(col => {
        const inp = tbody.querySelector(`input[data-row="${idx}"][data-col="${col}"]`);
        if (inp && h[col] !== undefined) {
          inp.value = h[col];
        }
      });
    });
  }

  function readCushionTable() {
    const tbody = document.getElementById('cushionTbody');
    const horses = [];
    for (let r = 0; r < currentTableRows; r++) {
      const obj = {};
      let hasData = false;
      CUSHION_COLS.forEach(col => {
        const inp = tbody.querySelector(`input[data-row="${r}"][data-col="${col}"]`);
        const val = inp ? inp.value.trim() : "";
        obj[col] = val;
        if (val !== "") hasData = true;
      });
      if (hasData) horses.push(obj);
    }
    return horses;
  }

  // ==========================================================================
  // 前走「一般競走」＆ 未知レース名 自動表記変換ロジック
  // ==========================================================================
  // 5月26日〜6月1日の唯一の日曜日（＝その年の日本ダービー開催日）を算出
  function getDerbyDate(year) {
    const d26 = new Date(year, 4, 26);
    const offset = (7 - d26.getDay()) % 7;
    return new Date(year, 4, 26 + offset);
  }

  // 全角カタカナを半角カタカナへ変換（長音はｰを優先）
  function toHalfWidthKatakana(str) {
    const kanaMap = {
      'ガ':'ｶﾞ','ギ':'ｷﾞ','グ':'ｸﾞ','ゲ':'ｹﾞ','ゴ':'ｺﾞ',
      'ザ':'ｻﾞ','ジ':'ｼﾞ','ズ':'ｽﾞ','ゼ':'ｾﾞ','ゾ':'ｿﾞ',
      'ダ':'ﾀﾞ','ヂ':'ﾁﾞ','ヅ':'ﾂﾞ','デ':'ﾃﾞ','ド':'ﾄﾞ',
      'バ':'ﾊﾞ','ビ':'ﾋﾞ','ブ':'ﾌﾞ','ベ':'ﾍﾞ','ボ':'ﾎﾞ',
      'パ':'ﾊﾟ','ピ':'ﾋﾟ','プ':'ﾌﾟ','ペ':'ﾍﾟ','ポ':'ﾎﾟ',
      'ヴ':'ｳﾞ',
      'ア':'ｱ','イ':'ｲ','ウ':'ｳ','エ':'ｴ','オ':'ｵ',
      'カ':'ｶ','キ':'ｷ','ク':'ｸ','ケ':'ｹ','コ':'ｺ',
      'サ':'ｻ','シ':'ｼ','ス':'ｽ','セ':'ｾ','ソ':'ｿ',
      'タ':'ﾀ','チ':'ﾁ','ツ':'ﾂ','テ':'ﾃ','ト':'ﾄ',
      'ナ':'ﾅ','ニ':'ﾆ','ヌ':'ﾇ','ネ':'ﾈ','ノ':'ﾉ',
      'ハ':'ﾊ','ヒ':'ﾋ','フ':'ﾌ','ヘ':'ﾍ','ホ':'ﾎ',
      'マ':'ﾏ','ミ':'ﾐ','ム':'ﾑ','メ':'ﾒ','モ':'ﾓ',
      'ヤ':'ﾔ','ユ':'ﾕ','ヨ':'ﾖ',
      'ラ':'ﾗ','リ':'ﾘ','ル':'ﾙ','レ':'ﾚ','ロ':'ﾛ',
      'ワ':'ﾜ','ヲ':'ｦ','ン':'ﾝ',
      'ァ':'ｧ','ィ':'ｨ','ゥ':'ｩ','ェ':'ｪ','ォ':'ｫ',
      'ッ':'ｯ','ャ':'ｬ','ュ':'ｭ','ョ':'ｮ','ー':'ｰ','・':'･'
    };
    return str.replace(/[ァ-ヶー・]/g, ch => kanaMap[ch] || ch);
  }

  // ドット幅上限(maxPts)以内に収まる最長部分文字列を返す
  function truncateByPoints(str, maxPts) {
    if (typeof get_points !== 'function') return str.slice(0, 4);
    let acc = "";
    for (const ch of str) {
      if (get_points(acc + ch) > maxPts) break;
      acc += ch;
    }
    return acc;
  }

  // 辞書未登録・未知の特別競走等に対する安全フォールバック短縮
  // ルール: 「〜ステークス」は「〜S」を優先。全角のままで48pt(特例54pt)に収まれば採用し、
  // 収まらない場合のみ半角カタカナ化して48pt(特例54pt)に収める
  function shortenUnknownRaceName(rawRace) {
    // 全角・半角の括弧とその中身（例: (大村)、（牝）など）を確実に除去
    let base = rawRace.replace(/[（(][^）)]*[）)]/g, "").replace(/[（(].*$/, "").trim();
    base = base.replace(/ステークス$/, "S");

    if (typeof get_points !== 'function') return base.slice(0, 4);
    if (get_points(base) <= 48) return base;

    const halfBase = toHalfWidthKatakana(base);
    if (get_points(halfBase) <= 48) return halfBase;
    if (get_points(halfBase) <= 54) return halfBase;

    return truncateByPoints(halfBase, 54);
  }

  function convertPrevRaceName(rawRace, distCourse, seirei, zensoDate) {
    const race = (rawRace || "").trim();
    const dc = (distCourse || "").trim();
    if (!race) return "";

    // 1. 既知レース辞書を最優先
    if (typeof shortened_racename !== 'undefined' && shortened_racename[race] !== undefined) {
      return shortened_racename[race];
    }

    const m = dc.match(/^(\d{3,4})\s*(芝ダ|芝|ダ)?$/);
    const distNum = m ? parseInt(m[1], 10) : 0;
    const courseRaw = (m && m[2]) ? m[2] : "";

    // 2. 障害の一般競走
    if (race.includes("障害") || courseRaw === "芝ダ") {
      return "障未勝";
    }

    const courseShort = courseRaw === "ダ" ? "ﾀﾞ" : (courseRaw === "芝" ? "芝" : "");
    let distShort = "";
    if (distNum > 0) {
      distShort = (distNum % 100 === 0)
        ? String(Math.floor(distNum / 100))
        : String(Math.floor(distNum / 10));
    }

    const noHinba = race.replace(/牝/g, "").trim();

    // 3. 新馬・未勝利
    if (noHinba.includes("新馬")) {
      return "新" + courseShort + distShort;
    }
    if (noHinba.includes("未勝利")) {
      return "未" + courseShort + distShort;
    }

    // 4. 1勝・2勝・3勝クラス（前走日と現馬齢から日本ダービー翌日基準で厳密算出）
    const winMatch = noHinba.match(/(2歳|3歳|3歳以上|4歳以上)?\s*([123])勝クラス/);
    if (winMatch) {
      const age = winMatch[1] || "";
      const clsNum = winMatch[2];
      let ageShort = "";

      if (age === "2歳") ageShort = "2歳";
      else if (age === "3歳") ageShort = "3歳";
      else if (age === "3歳以上") ageShort = "3上";
      else if (age === "4歳以上") ageShort = "4上";
      else {
        const ageNumMatch = (seirei || "").match(/(\d+)/);
        const curHorseAge = ageNumMatch ? parseInt(ageNumMatch[1], 10) : 0;

        const zdMatch = (zensoDate || "").match(/(\d{4})[\/\-年](\d{1,2})[\/\-月](\d{1,2})/);
        if (curHorseAge > 0 && zdMatch) {
          const prevYear  = parseInt(zdMatch[1], 10);
          const prevMonth = parseInt(zdMatch[2], 10);
          const prevDay   = parseInt(zdMatch[3], 10);

          const prevDateObj = new Date(prevYear, prevMonth - 1, prevDay);
          const derbyDateObj = getDerbyDate(prevYear);

          const curYear = new Date().getFullYear();
          const ageAtPrev = curHorseAge - (curYear - prevYear);
          const isSpringProgram = (prevDateObj <= derbyDateObj);

          if (ageAtPrev === 2) {
            ageShort = "2歳";
          } else if (ageAtPrev === 3) {
            ageShort = isSpringProgram ? "3歳" : "3上";
          } else if (ageAtPrev >= 4) {
            ageShort = isSpringProgram ? "4上" : "3上";
          }
        } else if (curHorseAge === 2) {
          ageShort = "2歳";
        }
      }
      return ageShort + clsNum + "勝";
    }

    // 5. 未知の特別競走・地方レース等の安全フォールバック短縮
    return shortenUnknownRaceName(race);
  }

  // ==========================================================================
  // 抽出データ一覧 -> 埋め込み文字列 への変換反映
  // ==========================================================================
  function applyCushionToPlanned() {
    const horses = readCushionTable();

    const outCols = {
      wakuban: [], umaban: [], shokin: [], blinker: [],
      marugaikakugai: [], maruchikakuchi: [], bamei: [], seirei: [],
      kinryo: [], kishu: [], shozoku: [], chokyoshi: [],
      zensoracemei: [], zensochakujun: [], fanrank: []
    };

    horses.forEach(h => {
      let wStr = h.waku;
      if (/^[1-8]$/.test(wStr)) wStr = widened_figure[wStr] + " ";
      else if (wStr === "") wStr = "　 ";
      outCols.wakuban.push(wStr);

      let uStr = h.uma;
      if (/^\d$/.test(uStr)) uStr = widened_figure[uStr] + " ";
      else if (uStr === "") uStr = "　 ";
      outCols.umaban.push(uStr);

      outCols.shokin.push(h.shokin);
      outCols.blinker.push(h.blinker);
      outCols.marugaikakugai.push(h.marugai);
      outCols.maruchikakuchi.push(h.maruchi);
      outCols.bamei.push(h.bamei);

      let sStr = h.seirei;
      if (sStr && !sStr.startsWith("[")) {
        sStr = "[" + sStr.replace("せん", "せ") + "]";
      }
      outCols.seirei.push(sStr);

      outCols.kinryo.push(h.kinryo);

      // 騎手変換（辞書未登録時は調教師と同様にスペース除去して3文字整形）
      let kRaw = h.kishu;
      let kMapped;
      if (typeof shortened_kishu !== 'undefined' && shortened_kishu[kRaw] !== undefined) {
        kMapped = shortened_kishu[kRaw];
      } else {
        let tmpK = kRaw.replace(/\s+/g, "");
        if (tmpK.length >= 3) kMapped = tmpK.substring(0, 3);
        else if (tmpK.length === 2) kMapped = tmpK.charAt(0) + "　 " + tmpK.charAt(1);
        else if (tmpK.length === 1) kMapped = "　 " + tmpK + " 　";
        else kMapped = "　  　 ";
      }
      outCols.kishu.push(kMapped);

      // 所属変換（未登録の本会外は「（他）」へフォールバック）
      let shz = h.shozoku;
      if (shz === "(美浦)" || shz === "美浦") shz = "（東）";
      else if (shz === "(栗東)" || shz === "栗東") shz = "（西）";
      else if (shz === "(本会外)" || shz === "本会外") {
        const hk = (typeof chokyoshi_shozoku !== 'undefined') ? chokyoshi_shozoku[h.chokyoshi] : "";
        if (hk === "英国") shz = "（英）";
        else if (hk === "仏国") shz = "（仏）";
        else if (hk === "香港") shz = "（香）";
        else if (hk === "愛国") shz = "（愛）";
        else if (hk === "米国") shz = "（米）";
        else shz = "（他）";
      }
      outCols.shozoku.push(shz);

      let cRaw = h.chokyoshi;
      let cKeyNoSpace = cRaw.replace(/\s+/g, "");
      let cMapped;
      if (typeof shortened_chokyoshi !== 'undefined' && shortened_chokyoshi[cRaw] !== undefined) {
        cMapped = shortened_chokyoshi[cRaw];
      } else if (typeof shortened_chokyoshi !== 'undefined' && shortened_chokyoshi[cKeyNoSpace] !== undefined) {
        cMapped = shortened_chokyoshi[cKeyNoSpace];
      } else {
        let tmp = cKeyNoSpace;
        if (tmp.length >= 3) cMapped = tmp.substring(0, 3);
        else if (tmp.length === 2) cMapped = tmp.charAt(0) + "　 " + tmp.charAt(1);
        else if (tmp.length === 1) cMapped = "　 " + tmp + " 　";
        else cMapped = "";
      }
      outCols.chokyoshi.push(cMapped);

      outCols.zensoracemei.push(convertPrevRaceName(h.zensorace, h.zensodist, h.seirei, h.zensodate));

      // 前走着順（1桁数字は全角化、中止は「止」、取消は「消」、除外は「除」、失格は「失」）
      let zChaku = h.zensochaku;
      if (/^\d$/.test(zChaku)) zChaku = widened_figure[zChaku];
      else if (zChaku === "中止") zChaku = "止";
      else if (zChaku === "取消") zChaku = "消";
      else if (zChaku === "除外") zChaku = "除";
      else if (zChaku === "失格") zChaku = "失";
      outCols.zensochakujun.push(zChaku);

      outCols.fanrank.push(h.fanrank);
    });

    Object.keys(outCols).forEach(id => {
      const el = document.getElementById(id);
      if (el) {
        el.value = outCols[id].length > 0 ? outCols[id].join("\n") + "\n" : "";
      }
    });
  }

  // ==========================================================================
  // HTML抽出処理（JRA出馬表 -> 抽出データ一覧 -> 埋め込み文字列 -> 猫表出力）
  // ==========================================================================
  function onClickNew() {
    const headerIds = ['dainankai','racemei','date','keibajou','racenum','turfdurt','distance','category','class','weight','starttime'];
    headerIds.forEach(id => {
      const el = document.getElementById(id);
      if (el) el.value = "";
    });

    const domParser = new DOMParser();
    const docc = domParser.parseFromString(origEl.value, "text/html");
    const syutsuba = docc.getElementById("syutsuba");
    if (!syutsuba) return;

    const tbody = syutsuba.querySelector("tbody");
    const extractedHorses = [];

    if (tbody) {
      tbody.querySelectorAll("tr").forEach(tr => {
        const horseCell = tr.querySelector("td.horse");
        if (!horseCell) return;

        let waku = "";
        const wakuImg = tr.querySelector("td.waku img");
        if (wakuImg && wakuImg.alt) {
          waku = wakuImg.alt.substring(1, 2);
        }

        let uma = "";
        let blinker = "";
        const numCell = tr.querySelector("td.num");
        if (numCell) {
          uma = numCell.textContent.trim();
          const bImg = numCell.querySelector("img");
          if (bImg && bImg.alt === "ブリンカー着用") blinker = "B";
        }

        let bamei = "";
        let marugai = "";
        let maruchi = "";
        const nameDiv = horseCell.querySelector(".name");
        if (nameDiv) {
          bamei = nameDiv.textContent.trim();
          const mImg = nameDiv.querySelector("img");
          if (mImg && mImg.alt) {
            if (mImg.alt.includes("マルガイ")) marugai = "(外)";
            else if (mImg.alt.includes("カクガイ")) marugai = "[外]";
            if (mImg.alt.includes("マルチ")) maruchi = "(地)";
            else if (mImg.alt.includes("カクチ")) maruchi = "[地]";
          }
        }

        let chokyoshi = "";
        let shozoku = "";
        const trainerP = horseCell.querySelector("p.trainer");
        if (trainerP) {
          const aTag = trainerP.querySelector("a");
          var firstTxt = trainerP.firstChild ? trainerP.firstChild.textContent : "";
          chokyoshi = aTag ? aTag.textContent.trim() : (firstTxt || "").trim();
          const divSpan = trainerP.querySelector("span.division") || trainerP.querySelector("span");
          if (divSpan) shozoku = divSpan.textContent.trim();
        }

        let seirei = "";
        let kinryo = "";
        let kishu = "";
        const jockeyCell = tr.querySelector("td.jockey");
        if (jockeyCell) {
          const ageP = jockeyCell.querySelector("p.age");
          if (ageP) {
            let aStr = ageP.textContent.trim();
            if (aStr.indexOf("/") !== -1) aStr = aStr.substring(0, aStr.indexOf("/"));
            seirei = aStr.replace("せん", "せ");
          }
          const wP = jockeyCell.querySelector("p.weight");
          if (wP) {
            kinryo = wP.textContent.trim().replace("kg", "").replace(".0", "");
          }
          const jP = jockeyCell.querySelector("p.jockey") || jockeyCell.querySelector(".jockey");
          if (jP) {
            const aTag = jP.querySelector("a");
            kishu = aTag ? aTag.textContent.trim() : jP.textContent.trim();
          }
        }

        let zensodate = "";
        let zensorace = "";
        let zensodist = "";
        let zensochaku = "";
        const past1 = tr.querySelector('[class^="past p1"]');
        if (past1) {
          const pDateDiv = past1.querySelector(".date_line .date");
          if (pDateDiv) {
            const dm = pDateDiv.textContent.trim().match(/(\d{4})年(\d{1,2})月(\d{1,2})日/);
            if (dm) {
              zensodate = `${dm[1]}/${dm[2].padStart(2, "0")}/${dm[3].padStart(2, "0")}`;
            } else {
              zensodate = pDateDiv.textContent.trim();
            }
          }

          const rNameDiv = past1.querySelector(".race_line .name");
          if (rNameDiv) zensorace = rNameDiv.textContent.trim();

          const distSpan = past1.querySelector(".info_line2 .dist");
          if (distSpan) zensodist = distSpan.textContent.trim();

          const placeDiv = past1.querySelector('.place_line [class^="place"]');
          if (placeDiv) zensochaku = placeDiv.textContent.trim().replace("着", "");
        }

        extractedHorses.push({
          waku, uma, shokin: "", blinker, marugai, maruchi,
          bamei, seirei, kinryo, kishu, shozoku, chokyoshi,
          zensodate, zensorace, zensodist, zensochaku, fanrank: ""
        });
      });
    }

    fillCushionTable(extractedHorses);
    applyCushionToPlanned();

    const raceHeader = syutsuba.querySelector(".race_header");
    if (raceHeader) {
      var dateEl = raceHeader.querySelector(".date_line .date");
      const dateText = (dateEl ? dateEl.textContent : "").trim();
      const dateMatch = dateText.match(/(\d+)月(\d+)日/);
      if (dateMatch) document.getElementById('date').value = dateMatch[1] + "/" + dateMatch[2];

      const jyoMatch = dateText.match(/\d+回([^\d]+)\d+日/);
      if (jyoMatch) document.getElementById('keibajou').value = jyoMatch[1].trim();

      var timeEl = raceHeader.querySelector(".date_line .time strong");
      const timeText = (timeEl ? timeEl.textContent : "").trim();
      const timeMatch = timeText.match(/(\d+)時(\d+)分/);
      if (timeMatch) document.getElementById('starttime').value = timeMatch[1] + "：" + timeMatch[2];

      var rNumImg = raceHeader.querySelector(".race_number img");
      const rNumAlt = rNumImg ? (rNumImg.alt || "") : "";
      const rNumMatch = rNumAlt.match(/(\d+)/);
      if (rNumMatch) document.getElementById('racenum').value = rNumMatch[1] + "R";

      var numEl = raceHeader.querySelector(".race_title .txt .cap .num");
      const numText = (numEl ? numEl.textContent : "").trim();
      document.getElementById('dainankai').value = numText;

      const rNameEl = raceHeader.querySelector(".race_title .txt .race_name");
      if (rNameEl) {
        let rName = "";
        rNameEl.childNodes.forEach(node => {
          if (node.nodeType === Node.TEXT_NODE) rName += node.textContent.trim();
        });
        var gradeImg = rNameEl.querySelector(".grade_icon img");
        const gradeAlt = gradeImg ? (gradeImg.alt || "") : "";
        const isJumpGrade = gradeAlt.includes("J･") || gradeAlt.includes("J・") || gradeAlt.includes("J.");
        const gradePrefix = isJumpGrade ? "J･" : "";
        let gradeStr = "";
        if (gradeAlt.includes("Ⅲ") || gradeAlt.includes("III")) gradeStr = `(${gradePrefix}GⅢ)`;
        else if (gradeAlt.includes("Ⅱ") || gradeAlt.includes("II")) gradeStr = `(${gradePrefix}GⅡ)`;
        else if (gradeAlt.includes("Ⅰ") || gradeAlt.includes("I")) gradeStr = `(${gradePrefix}GⅠ)`;
        else if (gradeAlt.includes("リステッド")) gradeStr = "(L)";
        document.getElementById('racemei').value = rName + gradeStr;
      }

      var catEl = raceHeader.querySelector(".type .category");
      var clsEl = raceHeader.querySelector(".type .class");
      var ruleEl = raceHeader.querySelector(".type .rule");
      var wgtEl = raceHeader.querySelector(".type .weight");
      const catText    = (catEl ? catEl.textContent : "").trim();
      const clsText    = (clsEl ? clsEl.textContent : "").trim();
      const ruleText   = (ruleEl ? ruleEl.textContent : "").trim().replace(/・/g, "･");
      const weightText = (wgtEl ? wgtEl.textContent : "").trim();
      const courseEl   = raceHeader.querySelector(".type .course");

      document.getElementById('category').value = catText;
      document.getElementById('class').value    = clsText + ruleText;
      document.getElementById('weight').value   = weightText;

      if (courseEl) {
        let dist = "";
        courseEl.childNodes.forEach(node => {
          if (node.nodeType === Node.TEXT_NODE) dist += node.textContent.trim();
        });
        dist = dist.replace(/,/g, "");
        if (dist) document.getElementById('distance').value = dist + "m";

        var detailEl = courseEl.querySelector(".detail");
        const detail = (detailEl ? detailEl.textContent : "").trim();
        document.getElementById('turfdurt').value = detail.replace(/[（）()]/g, "").replace(/・/g, "･").replace(/\s+/g, "");
      }
    }

    execNew();
  }

  // ==========================================================================
  // ヘッダーAA生成（可変幅・モナー両手○保護・オプション仕様対応）
  // ==========================================================================
  function buildHeaderAA(isMobile, isGp, isPre) {
    const getVal = id => { const el = document.getElementById(id); return el ? el.value.trim() : ""; };
    const kai   = getVal('dainankai');
    const rName = getVal('racemei');
    const dt    = getVal('date');
    const jyo   = getVal('keibajou');
    const rNum  = getVal('racenum');
    const td    = getVal('turfdurt');
    const dist  = getVal('distance');
    const cat   = getVal('category');
    const cls   = getVal('class');
    const wgt   = getVal('weight');
    const st    = getVal('starttime');

    const layout = window.nekohyoLayout || { bameiBars: 11, kinryoBars: 1 };
    const bBarsStr = "━".repeat(layout.bameiBars || 11);
    const kBarsStr = "━".repeat(layout.kinryoBars || 1);

    const titleStr = kai + rName;
    if (!titleStr && !dt && !isPre) return "";

    const titlePts = (typeof get_points === 'function') ? get_points(titleStr) : titleStr.length * 16;
    const N = Math.max(8, Math.ceil(titlePts / 16));
    const boxInnerWidth = N * 16;
    const padRight = blank_cache[boxInnerWidth - titlePts] || (typeof get_blank_string === 'function' ? get_blank_string(boxInnerWidth - titlePts) : "");

    const line1_left = "┏" + "━".repeat(N) + "┓";
    const line2_left = "┃" + titleStr + padRight + "┃";

    if (isMobile) {
      const mLine1 = line1_left + dt + " " + jyo + rNum;
      const mLine2 = line2_left + (st ? "発走" + st : "");
      const mLeft  = isPre ? "┣━━━" : "┣━┯━";
      const mBaseStr = `${mLeft}┯${bBarsStr}┯${kBarsStr}┯━━━┓`;
      const mBase = mBaseStr.split("");
      const stampIdx = N + 1;
      const rightEdgeIdx = mBase.length - 1;

      if (stampIdx < rightEdgeIdx) {
        mBase[stampIdx] = (mBase[stampIdx] === "┯") ? "┿" : "┻";
      } else if (stampIdx === rightEdgeIdx) {
        mBase[rightEdgeIdx] = "┫";
      } else {
        // タイトル枠の右端が表より広い場合：表の右端(┓)を ┳ にして右へ伸ばし ┛ で閉じる
        mBase[rightEdgeIdx] = "┳";
        while (mBase.length < stampIdx) {
          mBase.push("━");
        }
        mBase.push("┛");
      }
      return mLine1 + "\n" + mLine2 + "\n" + mBase.join("") + "\n";
    } else {
      const line1 = line1_left + " ∧＿∧　　" + dt + " " + jyo + rNum + " " + td + " " + dist;
      const line2 = line2_left + "（´∀｀　）＜" + cat + " " + cls + " " + wgt + " " + (st ? "発走" + st : "");

      const leftHead  = isPre ? "┣━━━" : "┣━┯━";
      const midHead   = `┯${bBarsStr}┯${kBarsStr}┯━━━┯━━━━━┯━━━━`;
      const rightHead = isGp  ? "┯━━┓" : "┓";
      const pcBaseStr = leftHead + midHead + rightHead;

      const pcBase = pcBaseStr.split("");
      const stamp = ["┻", "○", "━", "○"];
      const startIdx = N + 1;
      for (let k = 0; k < stamp.length; k++) {
        const pos = startIdx + k;
        if (pos < pcBase.length - 1) {
          if (k === 0 && pcBase[pos] === "┯") {
            pcBase[pos] = "┿";
          } else {
            pcBase[pos] = stamp[k];
          }
        }
      }
      return line1 + "\n" + line2 + "\n" + pcBase.join("") + "\n";
    }
  }

  function restoreNumericEntities(str) {
    return str.replace(/[\u2002-\u200A]/g, function(ch) {
      return "&#" + ch.charCodeAt(0) + ";";
    });
  }

  // ==========================================================================
  // 実行処理（PC版・スマホ版出力 ＆ JaneStyle厳密バイトカウント）
  // ==========================================================================
  function execNew() {
    if (typeof get_haritsuke_string === 'function') {
      get_haritsuke_string();
    }

    const elGp  = document.getElementById('chk_gp');
    const elPre = document.getElementById('chk_pre');
    const isGp  = elGp ? elGp.checked : false;
    const isPre = elPre ? elPre.checked : false;

    const outPcEl = document.getElementById('final_output');
    if (!outPcEl) return;
    let rawBody = outPcEl.innerHTML;
    rawBody = rawBody.replace(/<br\s*\/?>/gi, "").trimEnd();
    if (!rawBody) {
      outPcEl.innerHTML = "";
      const outMobileEl = document.getElementById('final_output_mobile');
      if (outMobileEl) outMobileEl.innerHTML = "";
      return;
    }

    rawBody = restoreNumericEntities(rawBody);

    const lines = rawBody.split("\n");
    const mobileLines = lines.map(line => {
      // 全角・半角すべての所属括弧（（東）/（西)/（他）等）にマッチ
      const m = line.match(/[（(][東西英仏香愛米他][）)]/);
      if (m && m.index > 0) {
        let leftPart = line.substring(0, m.index);
        if (leftPart.endsWith("｜")) {
          leftPart = leftPart.slice(0, -1) + "┃";
        } else if (/\|\s*(?:&#8202;|\u200A|\s)*$/.test(leftPart)) {
          leftPart = leftPart.replace(/\|\s*(?:&#8202;|\u200A|\s)*$/, "|");
        } else {
          leftPart = leftPart + "┃";
        }
        return leftPart;
      }
      return line;
    });


    const maxBytesEl = document.getElementById('maxBytes');
    const targetLimit = maxBytesEl ? (parseInt(maxBytesEl.value, 10) || 2048) : 2048;

    const layout = window.nekohyoLayout || { bameiBars: 11, kinryoBars: 1 };
    const bBarsStr = "━".repeat(layout.bameiBars || 11);
    const kBarsStr = "━".repeat(layout.kinryoBars || 1);

    const pcHeader  = buildHeaderAA(false, isGp, isPre);
    const leftFoot  = isPre ? "┗━━━" : "┗━┷━";
    const midFoot   = `┷${bBarsStr}┷${kBarsStr}┷━━━┷━━━━━┷━━━━`;
    const rightFoot = isGp  ? "┷━━┛\n" : "┛\n";
    const pcFooter  = leftFoot + midFoot + rightFoot;

    let pcFull = pcHeader + lines.join("\n") + "\n" + pcFooter;
    pcFull = optimizeSingleTable(pcFull, targetLimit);

    const mHeader   = buildHeaderAA(true, isGp, isPre);
    const mLeftFoot = isPre ? "┗━━━" : "┗━┷━";
    const mFooter   = `${mLeftFoot}┷${bBarsStr}┷${kBarsStr}┷━━━┛\n`;
    let mobileFull  = mHeader + mobileLines.join("\n") + "\n" + mFooter;

    outPcEl.innerHTML = pcFull;
    updateByteDisplay('byteCounterPc', pcFull, targetLimit);
    const htmlPcArea = document.getElementById('korewoharitsuke');
    if (htmlPcArea) {
      htmlPcArea.value = wrapHtmlDocument(pcFull);
    }

    const outMobileEl = document.getElementById('final_output_mobile');
    if (outMobileEl) {
      mobileFull = optimizeSingleTable(mobileFull, targetLimit);
      outMobileEl.innerHTML = mobileFull;
      updateByteDisplay('byteCounterMobile', mobileFull, targetLimit);
    }
    const htmlMobileArea = document.getElementById('korewoharitsuke_mobile');
    if (htmlMobileArea) {
      htmlMobileArea.value = wrapHtmlDocument(mobileFull);
    }
  }

  function wrapHtmlDocument(content) {
    const restored = restoreNumericEntities(content);
    return "<!DOCTYPE html>\n<html lang=\"ja\">\n<head>\n<meta charset=\"UTF-8\">\n<style>\nbody { font-family: \"MS PGothic\", \"ＭＳ Ｐゴシック\", sans-serif; font-size: 16px; line-height: 18px; white-space: pre; }\n</style>\n</head>\n<body>\n" + restored + "</body>\n</html>";
  }

  function buildCopyTextFromElement(elementId) {
    const out = document.getElementById(elementId);
    if (!out) return "";
    const rawHtml = out.innerHTML;
    const textWithEntities = rawHtml
      .replace(/<br\s*\/?>/gi, "\n")
      .replace(/&amp;/g, "&")
      .replace(/&lt;/g, "<")
      .replace(/&gt;/g, ">");
    return textWithEntities.replace(/\r?\n/g, "\r\n");
  }

  // ==========================================================================
  // JaneStyle完全一致 Shift-JISバイト数計算
  // ==========================================================================
  function countJaneStyleBytes(rawHtmlText) {
    if (!rawHtmlText) return 0;
    const restored = restoreNumericEntities(rawHtmlText)
      .replace(/<br\s*\/?>/gi, "\n")
      .replace(/\r?\n/g, "\n");

    let bytes = 0;
    for (let i = 0; i < restored.length; i++) {
      const c = restored.charCodeAt(i);
      if (c === 10) {
        bytes += 6;
      } else if (c <= 0x7F || (c >= 0xFF61 && c <= 0xFF9F)) {
        bytes += 1;
      } else {
        bytes += 2;
      }
    }
    return bytes;
  }

  function updateByteDisplay(counterId, rawText, limit) {
    const el = document.getElementById(counterId);
    if (!el) return;
    const bytes = countJaneStyleBytes(rawText);
    el.textContent = "現在: " + bytes + " / " + limit + " bytes";
    el.className = "byte-info " + (bytes <= limit ? "byte-ok" : "byte-warn");
  }

  function shiftPeriodsRightSafely(text) {
    return text.split("\n").map(line => {
      let prev;
      do {
        prev = line;
        for (let i = line.length - 2; i >= 0; i--) {
          if (line[i] === "." && (line[i + 1] === " " || line[i + 1] === "　")) {
            const candidate = line.slice(0, i) + line[i + 1] + "." + line.slice(i + 2);
            if (!/[　 ]{4,}/.test(candidate)) {
              line = candidate;
            }
          }
        }
      } while (line !== prev);
      return line;
    }).join("\n");
  }

  function optimizeSingleTable(htmlText, limit) {
    const elAuto = document.getElementById('chk_auto_compress');
    const autoComp = elAuto ? elAuto.checked : false;
    if (!autoComp || countJaneStyleBytes(htmlText) <= limit) return htmlText;

    let comp = htmlText;

    while (countJaneStyleBytes(comp) > limit && comp.includes(" &#8202;")) {
      comp = comp.replace(" &#8202;", "..");
    }

    if (countJaneStyleBytes(comp) > limit) {
      while (countJaneStyleBytes(comp) > limit && comp.includes("&#8198;")) {
        comp = comp.replace("&#8198;", ".");
      }
    }

    if (countJaneStyleBytes(comp) > limit) {
      while (countJaneStyleBytes(comp) > limit && comp.includes("&#8197; ")) {
        comp = comp.replace("&#8197; ", "...");
      }
    }

    comp = shiftPeriodsRightSafely(comp);

    return comp;
  }
});
