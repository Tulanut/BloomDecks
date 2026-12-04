/* BloomDecks AI prompt, forgiving bulk parser, and pure client-side .pdf/.txt extractor. */
(function (root) {
  'use strict';

  const AI_PROMPT = 'Act as an ADHD study coach. Break down my attached lecture notes or syllabus into bite-sized 15-to-45-minute study tasks for a 15-day cycle. Output ONLY plain lines in this exact format with no intro or bullet points: Subject Name | Task Title | Points (1-5) | Copies (1-5). Use 1 pt for easy 10-min tasks, 2-3 pts for light review/practice, and 4-5 pts for heavy labs/revision.';

  const SAMPLE_AI_TEXT = [
    'Operating Systems | Skim Process Scheduling Notes | 1 | 3',
    '2. Operating Systems | Trace Round-Robin Examples | 2 | 2',
    '- Operating Systems | Implement Mutex Lab Exercise | 4 | 2',
    'Discrete Math | Review Truth Table Equivalences | 1 | 2',
    'Discrete Math | Solve Graph Theory Problem Set | 3',
    'Software Engineering | Draft User Story Acceptance Tests | 2 | 2'
  ].join('\n');

  function clampInt(val, min, max, fallback) {
    const m = String(val || '').match(/\d+/);
    if (!m) return fallback;
    const n = parseInt(m[0], 10);
    if (Number.isNaN(n)) return fallback;
    return Math.max(min, Math.min(max, n));
  }

  function stripLead(line) {
    let s = String(line || '').trim();
    let prev = '';
    while (s !== prev) {
      prev = s;
      s = s.replace(/^\s*(?:[-*•–—‣▪◦]+|\d+[.)\]]|\[[ xX]?\])\s*/, '');
    }
    s = s.replace(/^[*_`]+|[*_`]+$/g, '').trim();
    return s;
  }

  function cleanCell(cell) {
    return String(cell || '').trim().replace(/^[*_`]+|[*_`]+$/g, '').trim();
  }

  function parseBulkLines(rawText, defaultSubject) {
    const fallbackSubj = String(defaultSubject || '').trim() || 'General';
    const rawLines = String(rawText || '').split(/\r?\n/);
    const cleaned = [];

    for (const raw of rawLines) {
      const s = stripLead(raw);
      if (!s) continue;
      if (/^\|?[\s:-]+(?:\|[\s:-]+)+\|?$/.test(s)) continue; // markdown table divider
      cleaned.push(s);
    }

    const pipeLines = cleaned.filter((l) => l.includes('|'));
    const out = [];

    if (pipeLines.length > 0) {
      for (const line of pipeLines) {
        const parts = line.replace(/^\||\|$/g, '').split('|').map(cleanCell);
        if (parts.length < 2) continue;
        if (/^subject(?:\s+name)?$/i.test(parts[0]) && /^task(?:\s+title)?$/i.test(parts[1])) continue;

        let subject = fallbackSubj;
        let name = '';
        let pts = 2;
        let copies = 1;

        if (parts.length >= 4) {
          subject = parts[0] || fallbackSubj;
          name = parts[1];
          pts = clampInt(parts[2], 1, 5, 2);
          copies = clampInt(parts[3], 1, 5, 1);
        } else if (parts.length === 3) {
          subject = parts[0] || fallbackSubj;
          name = parts[1];
          pts = clampInt(parts[2], 1, 5, 2);
          copies = 1;
        } else {
          if (/^\s*[1-5]\s*(?:pts?|points?)?\s*$/i.test(parts[1])) {
            subject = fallbackSubj;
            name = parts[0];
            pts = clampInt(parts[1], 1, 5, 2);
          } else {
            subject = parts[0] || fallbackSubj;
            name = parts[1];
          }
        }

        if (name) {
          out.push({
            subject: subject.slice(0, 60),
            name: name.slice(0, 120),
            pts,
            copies
          });
        }
      }
      return out;
    }

    // Fallback: plain bulleted/listed text without pipes
    for (const line of cleaned) {
      if (line.length >= 3 && line.length <= 140) {
        out.push({
          subject: fallbackSubj.slice(0, 60),
          name: line.slice(0, 120),
          pts: 2,
          copies: 1
        });
      }
    }
    return out;
  }

  /* ---------- Pure Client-Side PDF Text Extraction ---------- */

  function bytesToLatin1(u8) {
    let s = '';
    const chunk = 0x8000;
    for (let i = 0; i < u8.length; i += chunk) {
      s += String.fromCharCode.apply(null, u8.subarray(i, i + chunk));
    }
    return s;
  }

  function latin1ToBytes(str) {
    const out = new Uint8Array(str.length);
    for (let i = 0; i < str.length; i++) out[i] = str.charCodeAt(i) & 0xff;
    return out;
  }

  async function inflatePdfStream(bytes) {
    if (typeof DecompressionStream === 'undefined') return '';
    for (const format of ['deflate', 'deflate-raw']) {
      try {
        const ds = new DecompressionStream(format);
        const writer = ds.writable.getWriter();
        writer.write(bytes);
        writer.close();
        const buf = await new Response(ds.readable).arrayBuffer();
        return bytesToLatin1(new Uint8Array(buf));
      } catch (e) { /* try next format */ }
    }
    return '';
  }

  function decodePdfLiteral(raw) {
    let out = '';
    for (let i = 0; i < raw.length; i++) {
      const ch = raw[i];
      if (ch !== '\\') {
        out += ch;
        continue;
      }
      i++;
      if (i >= raw.length) break;
      const esc = raw[i];
      if (esc === 'n') out += '\n';
      else if (esc === 'r') out += '\r';
      else if (esc === 't') out += '\t';
      else if (esc === 'b') out += '\b';
      else if (esc === 'f') out += '\f';
      else if (esc === '\r') { if (raw[i + 1] === '\n') i++; }
      else if (esc === '\n') { /* line continuation */ }
      else if (esc >= '0' && esc <= '7') {
        let oct = esc;
        if (i + 1 < raw.length && raw[i + 1] >= '0' && raw[i + 1] <= '7') oct += raw[++i];
        if (i + 1 < raw.length && raw[i + 1] >= '0' && raw[i + 1] <= '7') oct += raw[++i];
        out += String.fromCharCode(parseInt(oct, 8));
      } else {
        out += esc;
      }
    }
    return out;
  }

  function decodePdfHex(hexStr) {
    const clean = hexStr.replace(/\s+/g, '');
    if (!clean) return '';
    const padded = clean.length % 2 === 1 ? clean + '0' : clean;
    const bytes = [];
    for (let i = 0; i < padded.length; i += 2) {
      bytes.push(parseInt(padded.slice(i, i + 2), 16));
    }
    if (bytes.length >= 2 && bytes[0] === 0xFE && bytes[1] === 0xFF) {
      let out = '';
      for (let i = 2; i + 1 < bytes.length; i += 2) {
        out += String.fromCharCode((bytes[i] << 8) | bytes[i + 1]);
      }
      return out;
    }
    return bytes.map((b) => String.fromCharCode(b)).join('');
  }

  function extractTextOperators(content) {
    const chunks = [];
    const btRe = /\bBT\b([\s\S]*?)\bET\b/g;
    let m;
    while ((m = btRe.exec(content)) !== null) {
      const block = m[1];
      let i = 0;
      const n = block.length;
      const stack = [];
      let lineBuf = '';
      let lastTmY = null;

      const flushLine = () => {
        if (lineBuf.trim()) chunks.push(lineBuf.trim());
        lineBuf = '';
      };

      while (i < n) {
        const c = block[i];
        if (c === ' ' || c === '\t' || c === '\r' || c === '\n' || c === '\f') {
          i++;
          continue;
        }
        if (c === '%') {
          while (i < n && block[i] !== '\n' && block[i] !== '\r') i++;
          continue;
        }
        if (c === '(') {
          i++;
          let depth = 1;
          let raw = '';
          while (i < n && depth > 0) {
            const ch = block[i];
            if (ch === '\\' && i + 1 < n) {
              raw += ch + block[i + 1];
              i += 2;
              continue;
            }
            if (ch === '(') depth++;
            else if (ch === ')') {
              depth--;
              if (depth === 0) { i++; break; }
            }
            raw += ch;
            i++;
          }
          stack.push({ type: 'str', val: decodePdfLiteral(raw) });
          continue;
        }
        if (c === '<') {
          if (block[i + 1] === '<') {
            i += 2;
            while (i < n && !(block[i] === '>' && block[i + 1] === '>')) i++;
            i += 2;
            continue;
          }
          i++;
          let hex = '';
          while (i < n && block[i] !== '>') hex += block[i++];
          if (block[i] === '>') i++;
          stack.push({ type: 'str', val: decodePdfHex(hex) });
          continue;
        }
        if (c === '[') {
          i++;
          const arr = [];
          while (i < n && block[i] !== ']') {
            const ac = block[i];
            if (ac === '(') {
              i++;
              let depth = 1;
              let raw = '';
              while (i < n && depth > 0) {
                const ch = block[i];
                if (ch === '\\' && i + 1 < n) { raw += ch + block[i + 1]; i += 2; continue; }
                if (ch === '(') depth++;
                else if (ch === ')') { depth--; if (depth === 0) { i++; break; } }
                raw += ch;
                i++;
              }
              arr.push({ type: 'str', val: decodePdfLiteral(raw) });
            } else if (ac === '<') {
              i++;
              let hex = '';
              while (i < n && block[i] !== '>') hex += block[i++];
              if (block[i] === '>') i++;
              arr.push({ type: 'str', val: decodePdfHex(hex) });
            } else if (/[0-9.\-+]/.test(ac)) {
              let num = '';
              while (i < n && /[0-9.\-+]/.test(block[i])) num += block[i++];
              arr.push({ type: 'num', val: parseFloat(num) });
            } else {
              i++;
            }
          }
          if (block[i] === ']') i++;
          stack.push({ type: 'arr', val: arr });
          continue;
        }
        if (c === '\'' || c === '"') {
          const op = c;
          i++;
          flushLine();
          const last = stack.pop();
          if (last && last.type === 'str') lineBuf += last.val;
          if (op === '"') { stack.pop(); stack.pop(); }
          stack.length = 0;
          continue;
        }

        // Token (number, /Name, or operator)
        let tok = '';
        while (i < n && !/[\s()<>\[\]\/%'"]/.test(block[i])) tok += block[i++];
        if (!tok && block[i] === '/') {
          tok = '/';
          i++;
          while (i < n && !/[\s()<>\[\]\/%'"]/.test(block[i])) tok += block[i++];
        }
        if (!tok) { i++; continue; }

        if (/^[+-]?(?:\d+\.?\d*|\.\d+)$/.test(tok)) {
          stack.push({ type: 'num', val: parseFloat(tok) });
        } else if (tok === 'Tj') {
          const last = stack.pop();
          if (last && last.type === 'str') lineBuf += last.val;
          stack.length = 0;
        } else if (tok === 'TJ') {
          const last = stack.pop();
          if (last && last.type === 'arr') {
            last.val.forEach((it) => {
              if (it.type === 'str') lineBuf += it.val;
              else if (it.type === 'num' && it.val < -120) lineBuf += ' ';
            });
          }
          stack.length = 0;
        } else if (tok === 'Td' || tok === 'TD') {
          const ty = stack.length >= 1 ? stack[stack.length - 1].val : 0;
          if (typeof ty === 'number' && Math.abs(ty) > 0.5) flushLine();
          else if (lineBuf && !lineBuf.endsWith(' ')) lineBuf += ' ';
          stack.length = 0;
        } else if (tok === 'T*') {
          flushLine();
          stack.length = 0;
        } else if (tok === 'Tm') {
          const y = stack.length >= 1 ? stack[stack.length - 1].val : null;
          if (typeof y === 'number' && lastTmY !== null && Math.abs(y - lastTmY) > 1.5) flushLine();
          else if (lineBuf && !lineBuf.endsWith(' ')) lineBuf += ' ';
          if (typeof y === 'number') lastTmY = y;
          stack.length = 0;
        } else {
          stack.length = 0;
        }
      }
      flushLine();
    }
    return chunks.join('\n');
  }

  async function extractTextFromPdfBytes(uint8Array) {
    const raw = bytesToLatin1(uint8Array);
    const pieces = [];

    // Also inspect uncompressed top-level BT..ET blocks outside stream bodies
    const stripped = raw.replace(/stream\r?\n[\s\S]*?endstream/g, ' ');
    const topText = extractTextOperators(stripped);
    if (topText) pieces.push(topText);

    const streamRe = /stream\r?\n([\s\S]*?)endstream/g;
    let m;
    while ((m = streamRe.exec(raw)) !== null) {
      const dictSlice = raw.slice(Math.max(0, m.index - 450), m.index);
      if (/\/Subtype\s*\/Image\b/i.test(dictSlice) || /\/DCTDecode\b/i.test(dictSlice)) continue;

      let body = m[1];
      if (body.endsWith('\r\n')) body = body.slice(0, -2);
      else if (body.endsWith('\n') || body.endsWith('\r')) body = body.slice(0, -1);

      let decoded = body;
      if (/\/FlateDecode\b/i.test(dictSlice)) {
        decoded = await inflatePdfStream(latin1ToBytes(body));
      }
      if (decoded && decoded.indexOf('BT') !== -1) {
        const txt = extractTextOperators(decoded);
        if (txt) pieces.push(txt);
      }
    }

    return pieces.join('\n')
      .replace(/[^\S\r\n]+/g, ' ')
      .replace(/\n{3,}/g, '\n\n')
      .trim();
  }

  async function extractTextFromFile(file) {
    if (!file) return '';
    const isPdf = /\.pdf$/i.test(file.name || '') || file.type === 'application/pdf';
    if (isPdf) {
      const buf = await file.arrayBuffer();
      return extractTextFromPdfBytes(new Uint8Array(buf));
    }
    return await file.text();
  }

  const api = {
    AI_PROMPT,
    SAMPLE_AI_TEXT,
    parseBulkLines,
    extractTextFromPdfBytes,
    extractTextFromFile
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.BloomImporter = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
