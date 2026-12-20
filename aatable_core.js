/**
 * JRA出馬表 テキスト罫線表変換ツール
 * Author: Suuri Repertory (Commit Hash: dff57054de7c)
 * Version: v0.1.0 | SPDX-License-Identifier: MIT
 */

var long_bamei_length = 11; // デフォルト11ブロック(176pt)。長い馬名がある場合は動的に拡張される
window.nekohyoLayout = {
  bameiBars: 11,   // 馬名＋性齢欄の「━」の本数（最小11）
  kinryoBars: 1    // 斤量欄の「━」の本数（通常1、小数点あり2）
};

const parser = new DOMParser();

// ==========================================================================
// 1. DOM要素の取得
// ==========================================================================
var checkButton = document.getElementById('checkButton');
var execButton  = document.getElementById('execButton');
var element     = document.getElementById('original');
var final_output = document.getElementById('final_output');

var waku_list            = document.getElementById('wakuban');
var num_list             = document.getElementById('umaban');
var shokin_list          = document.getElementById('shokin');
var blinker_list         = document.getElementById('blinker');
var bamei_list           = document.getElementById('bamei');
var marugaikakugai_list  = document.getElementById('marugaikakugai');
var maruchikakuchi_list  = document.getElementById('maruchikakuchi');
var seirei_list          = document.getElementById('seirei');
var kinryo_list          = document.getElementById('kinryo');
var kishu_list           = document.getElementById('kishu');
var shozoku_list         = document.getElementById('shozoku');
var chokyoshi_list       = document.getElementById('chokyoshi');
var zensoracemei_list    = document.getElementById('zensoracemei');
var zensochakujun_list   = document.getElementById('zensochakujun');
var fanrank_list         = document.getElementById('fanrank');
var korewoharitsuke_list = document.getElementById('korewoharitsuke');

var waku_array, num_array, shokin_array, blinker_array, bamei_array, marugaikakugai_array, maruchikakuchi_array;
var seirei_array, kinryo_array, kishu_array, shozoku_array, chokyoshi_array, zensoracemei_array, zensochakujun_array, fanrank_array;

// ==========================================================================
// 2. クリア処理
// ==========================================================================
function onClick() {
  waku_list.value = ""; num_list.value = ""; if (shokin_list) shokin_list.value = "";
  blinker_list.value = ""; bamei_list.value = "";
  marugaikakugai_list.value = ""; maruchikakuchi_list.value = ""; seirei_list.value = "";
  kinryo_list.value = ""; kishu_list.value = ""; chokyoshi_list.value = "";
  shozoku_list.value = ""; zensoracemei_list.value = ""; zensochakujun_list.value = "";
  if (fanrank_list) fanrank_list.value = "";
}

// ==========================================================================
// 3. フォーマット出力処理 (get_haritsuke_string)
// ==========================================================================
function get_haritsuke_string() {
  var output = "";
  var output_forHTML = "";

  // 修正前
  // const isGp = document.getElementById('chk_gp')?.checked || false;
  // const isPre = document.getElementById('chk_pre')?.checked || false;

  // 修正後（Windows 7 古いブラウザ完全互換）
  var elGp = document.getElementById('chk_gp');
  var elPre = document.getElementById('chk_pre');
  var isGp = elGp ? elGp.checked : false;
  var isPre = elPre ? elPre.checked : false;

  waku_array = waku_list.value.split("\n");
  num_array = num_list.value.split("\n");
  shokin_array = shokin_list ? shokin_list.value.split("\n") : [];
  blinker_array = blinker_list.value.split("\n");
  bamei_array = bamei_list.value.split("\n");
  kishu_array = kishu_list.value.split("\n");
  marugaikakugai_array = marugaikakugai_list.value.split("\n");
  maruchikakuchi_array = maruchikakuchi_list ? maruchikakuchi_list.value.split("\n") : [];
  seirei_array = seirei_list.value.split("\n");
  kinryo_array = kinryo_list.value.split("\n");
  shozoku_array = shozoku_list.value.split("\n");
  chokyoshi_array = chokyoshi_list.value.split("\n");
  zensoracemei_array = zensoracemei_list.value.split("\n");
  zensochakujun_array = zensochakujun_list.value.split("\n");
  fanrank_array = fanrank_list ? fanrank_list.value.split("\n") : [];

  var zenso_target_length = 4 * 16;
  var shutsubatousu = Math.max(0, bamei_array.length - 1);
  if (bamei_array.length > 0 && bamei_array[bamei_array.length - 1].trim() !== "") {
    shutsubatousu = bamei_array.length;
  }

  // 全出走馬の「馬名＋性齢」最大幅と「斤量」最大幅を事前スキャン
  var maxBameiPts = 11 * 16; // 最低11ブロック(176pt)
  var maxKinryoPts = 16;     // 最低1ブロック(16pt)
  for (var k = 0; k < shutsubatousu; ++k) {
    var bVal = bamei_array[k] || "";
    var sVal = shokin_array[k] || "";
    var nVal = num_array[k] || "";
    if (!bVal && !sVal && !nVal.trim()) continue;

    var testStr1 = (blinker_array[k] || "") + (marugaikakugai_array[k] || "") + (maruchikakuchi_array[k] || "") + bVal + (seirei_array[k] || "");
    var pts1 = get_points(testStr1);
    if (pts1 > maxBameiPts) {
      maxBameiPts = pts1;
    }

    var testKin = (kinryo_array[k] || "").trim();
    var ptsKin = get_points(testKin);
    if (ptsKin > maxKinryoPts) {
      maxKinryoPts = ptsKin;
    }
  }

  // ヘッダー・フッターおよびデータ行で共有するブロック数を確定
  var bameiBars = Math.max(11, Math.ceil(maxBameiPts / 16));
  var kinryoBars = Math.max(1, Math.ceil(maxKinryoPts / 16));
  long_bamei_length = bameiBars;
  window.nekohyoLayout = { bameiBars: bameiBars, kinryoBars: kinryoBars };

  for (var i = 0; i < shutsubatousu; ++i) {
    var bameiVal = bamei_array[i] || "";
    var shokinVal = shokin_array[i] || "";
    var numVal = num_array[i] || "";
    if (!bameiVal && !shokinVal && !numVal.trim()) continue;

    var wakuVal = waku_array[i] || "　 ";
    var blinkerVal = blinker_array[i] || "";
    var marugaiVal = marugaikakugai_array[i] || "";
    var maruchiVal = maruchikakuchi_array[i] || "";
    var seireiVal = seirei_array[i] || "";
    var kinryoVal = (kinryo_array[i] || "").trim();
    var raceVal = zensoracemei_array[i] || "";
    var chakuVal = zensochakujun_array[i] || "";
    var fanVal = fanrank_array[i] || "";

    var str;
    var chokyoshiRight;
    str = blinkerVal + marugaiVal + maruchiVal + bameiVal + seireiVal;
    var str_length_1 = get_points(str);

    // 斤量のパディング（通常16pt、小数点付き等がある場合は32ptに右詰め揃え）
    var kinryoTargetPts = kinryoBars * 16;
    var kinryoPts = get_points(kinryoVal);
    // 修正前（右揃え）
    // var kinryoPadded = get_blank_string(Math.max(0, kinryoTargetPts - kinryoPts)) + kinryoVal;
    // 修正後（左揃え：十の位・一の位・小数点の位置を縦に揃える）
    var kinryoPadded = kinryoVal + get_blank_string(Math.max(0, kinryoTargetPts - kinryoPts));

    var zenso_str = raceVal + chakuVal;
    var str_length_2 = get_points(zenso_str);

    if (str_length_2 <= zenso_target_length) {
      chokyoshiRight = "｜";
      zenso_str = raceVal + get_blank_string(zenso_target_length - str_length_2) + chakuVal;
    } else {
      chokyoshiRight = " &#8202;|";
      zenso_str = get_blank_string(zenso_target_length + 6 - str_length_2) + raceVal + chakuVal;
    }

    var targetKishu = kishu_array[i] !== undefined ? kishu_array[i].replace(/[\r\n]/g, "") : "";
    var mappedKishu = shortened_kishu[targetKishu] !== undefined ? shortened_kishu[targetKishu] : targetKishu;
    var str_length_3 = get_points(mappedKishu);

    var kishuLeft = "";
    if (str_length_3 <= 48) {
      kishuLeft = "｜" + get_blank_string(3 * 16 - str_length_3);
    } else {
      kishuLeft = " &#8202;|" + get_blank_string((3 * 16 + 6) - str_length_3);
    }

    var kishuRight = "｜";
    var shozoku = shozoku_array[i] || "";
    var chokyoshi = chokyoshi_array[i] || "";
    var chokyoshi_length = get_points(chokyoshi);

    if (str_length_3 > 54) {
      if (str_length_3 <= 60) {
        kishuRight = get_blank_string(3 * 16 + 12 - str_length_3) + "| &#8202;";
        if (chokyoshi_length > 48) {
          if (chokyoshi_length <= 52) {
            shozoku = shozoku.slice(0,2) + ')' + get_blank_string(52 - chokyoshi_length);
          } else if (chokyoshi_length <= 58) {
            shozoku = shozoku.slice(0,2) + ')';
            if (chokyoshiRight == "｜") {
              chokyoshiRight = get_blank_string(6 - (58 - chokyoshi_length)) +  "| &#8202;";
            } else if (chokyoshiRight == " &#8202;|") {
              chokyoshiRight = get_blank_string(6 - (58 - chokyoshi_length)) +  "|";
            }
          } else if (chokyoshi_length <= 64) {
            shozoku = shozoku.slice(0,2) + ')';
            if (chokyoshiRight == "｜") {
              chokyoshiRight = "| &#8202;";
              kishuRight = get_blank_string(3 * 16 + 12 - str_length_3) + "|" + get_blank_string(64 - chokyoshi_length);
            } else if (chokyoshiRight == " &#8202;|") {
              chokyoshiRight = "|";
              kishuRight = get_blank_string(3 * 16 + 12 - str_length_3) + "|" + get_blank_string(64 - chokyoshi_length);
            }
          }
        } else if (chokyoshi_length < 48) {
          if (chokyoshiRight == "｜") {
            chokyoshiRight = get_blank_string(48 - chokyoshi_length) +  "｜";
          } else if (chokyoshiRight == " &#8202;|") {
            chokyoshiRight = get_blank_string(48 - chokyoshi_length) +  "|";
          }
        }
      } else {
        kishuRight = get_blank_string(3 * 16 + 22 - str_length_3);
        shozoku = '(' + shozoku.slice(1,3);
      }
    } else {
      if (chokyoshi_length > 48) {
        if (chokyoshi_length <= 52) {
          shozoku = shozoku.slice(0,2) + ')' + get_blank_string(52 - chokyoshi_length);
        } else if (chokyoshi_length <= 58) {
          shozoku = shozoku.slice(0,2) + ')';
          if (chokyoshiRight == "｜") {
            chokyoshiRight = get_blank_string(6 - (58 - chokyoshi_length)) +  "| &#8202;";
          } else if (chokyoshiRight == " &#8202;|") {
            chokyoshiRight = get_blank_string(6 - (58 - chokyoshi_length)) +  "|";
          }
        } else if (chokyoshi_length <= 64) {
          shozoku = shozoku.slice(0,2) + ')';
          if (chokyoshiRight == "｜") {
            chokyoshiRight = "| &#8202;";
            kishuRight = get_blank_string(3 * 16 + 12 - str_length_3) + "|" + get_blank_string(64 - chokyoshi_length);
          } else if (chokyoshiRight == " &#8202;|") {
            chokyoshiRight = "|";
            kishuRight = get_blank_string(3 * 16 + 12 - str_length_3) + "|" + get_blank_string(64 - chokyoshi_length);
          }
        }
      } else if (chokyoshi_length < 48) {
        if (chokyoshiRight == "｜") {
          chokyoshiRight = get_blank_string(48 - chokyoshi_length) +  "｜";
        } else if (chokyoshiRight == " &#8202;|") {
          chokyoshiRight = get_blank_string(48 - chokyoshi_length) +  "|";
        }
      }
    }

    // 左端列の構築（出馬投票前：賞金48pt｜、通常/GP：枠｜馬｜ ※取消・除外は左縦線を省略して48ptに揃える）
    var leftCols = "";
    if (isPre) {
      var shokinPts = get_points(shokinVal);
      var shokinPadded = get_blank_string(Math.max(0, 48 - shokinPts)) + shokinVal;
      leftCols = "┃" + shokinPadded + "｜";
    } else {
      var trimmedNum = numVal.trim();
      if (trimmedNum === "取消" || trimmedNum === "除外") {
        // 枠(16pt) + "取消"/"除外"(32pt) = 48pt（縦線1本分を吸収して右の列ズレを完全に防ぐ）
        leftCols = "┃" + wakuVal + trimmedNum + "｜";
      } else {
        leftCols = "┃" + wakuVal + "｜" + numVal + "｜";
      }
    }

    // 右端列の構築（グランプリ仕様：｜ファン投票順位32pt┃、それ以外：┃）
    var rightEnd = "┃";
    if (isGp) {
      var fanPts = get_points(fanVal);
      var fanPadded = get_blank_string(Math.max(0, 32 - fanPts)) + fanVal;
      rightEnd = "｜" + fanPadded + "┃";
    }

    var lineParts = 
      leftCols +
      blinkerVal + marugaiVal + maruchiVal + bameiVal + 
      get_blank_string(long_bamei_length * 16 - str_length_1) + seireiVal +
      "｜" + kinryoPadded +
      kishuLeft + mappedKishu + kishuRight +
      shozoku + chokyoshi + chokyoshiRight +
      zenso_str + rightEnd;

    output_forHTML += lineParts + "<br>\n";
    output += lineParts + "\n";
  }

  if (korewoharitsuke_list) {
    korewoharitsuke_list.value = "<html>\n" + output_forHTML + "</html>";
  }

  if (final_output) {
    if (final_output.tagName === "TEXTAREA") {
      final_output.value = output;
    } else {
      final_output.innerHTML = output;
    }
  }
}

// ==========================================================================
// 4. 文字幅計算・特殊空白パディング関数
// ==========================================================================
function get_points(str) {
  if (!str) return 0;
  var cw = character_width_pts_MSPGothic_16P;
  var length = 0;

  for (var i = 0; i !== str.length; ++i) {
    var c = str[i];
    if (c === '\n') break;

    if (c === '&' && str.indexOf(';', i) !== -1) {
      var sub = str.substring(i, i + 8);
      if (sub.indexOf('&#8195;') !== -1) { length += 16; i += 6; continue; }
      if (sub.indexOf('&#8196;') !== -1) { length += 5;  i += 6; continue; }
      if (sub.indexOf('&#8197;') !== -1) { length += 4;  i += 6; continue; }
      if (sub.indexOf('&#8198;') !== -1) { length += 3;  i += 6; continue; }
      if (sub.indexOf('&#8201;') !== -1) { length += 2;  i += 6; continue; }
      if (sub.indexOf('&#8202;') !== -1) { length += 1;  i += 6; continue; }
    }

    length += (cw[c] !== undefined) ? cw[c] : 16;
  }
  return length;
}

function get_blank_string(length) {
  var short_blank = ["", "&#8202;", "&#8201;", "&#8198;", "&#8197;", "&#8196;"];
  var str = ""; 

  while (length >= 50) {
    if (length >= 66 || length === 54 || length === 60) {
      str += "　　　&#8195;"; length -= 49;
    } else if (length === 50 || length === 55 || length === 61) {
      str += "　　　&#8202; 　"; length -= 50;
    } else if (length === 51 || length === 56 || length === 62) {
      str += "　　　&#8201; 　"; length -= 51;
    } else if (length === 52 || length === 57 || length === 63) {
      str += "　　　&#8198; 　"; length -= 52;
    } else if (length === 53 || length === 58 || length === 64) {
      str += "　　　&#8197; 　"; length -= 53;
    } else if (length === 59 || length === 65) {
      str += "　　　&#8196; 　"; length -= 54;
    } else {
      str += "　"; length -= 16;
    }
  }

  while (length >= 28) { str += "　"; length -= 11; }
  if (length === 22) { str += " &#8202;　 "; length = 0; }
  if (length >= 17) { str += "　"; length -= 11; }

  if (length >= 12) {
    str += short_blank[length - 11] + "　"; length = 0;
  } else if (length === 11) {
    str += "　"; length = 0;
  } else if (length >= 6) {
    str += short_blank[length - 5] + " "; length = 0;
  } else if (length === 5) {
    str += " "; length = 0;
  } else if (length >= 1) {
    str += short_blank[length]; length = 0;
  }
  return str;
}

// ==========================================================================
// 5. UI同期 (ResizeObserverによるリサイズ同期)
// ==========================================================================
var textareas = document.querySelectorAll('.sync-size');
if (textareas.length > 0 && typeof ResizeObserver !== 'undefined') {
  var isSyncingHeight = false;
  var ro = new ResizeObserver(function(entries) {
    if (isSyncingHeight) return;
    for (var i = 0; i < entries.length; i++) {
      var target = entries[i].target;
      if (target === document.activeElement || target.matches(':hover')) {
        isSyncingHeight = true;
        var newHeight = target.style.height;
        if (newHeight) {
          textareas.forEach(function(ta) {
            if (ta !== target) ta.style.height = newHeight;
          });
        }
        requestAnimationFrame(function() { isSyncingHeight = false; });
        break;
      }
    }
  });
  textareas.forEach(function(ta) { ro.observe(ta); });
}
