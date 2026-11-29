/* Penerjemah subset bahasa -> JavaScript.
   Tujuan: perintah CodeQuest (gerak, bisaLewat, posisi) bisa ditulis
   dengan sintaks dasar bahasa populer. Bukan implementasi bahasa penuh. */
(function (root) {
  const STRING_RE = /("(?:[^"\\]|\\.)*"|'(?:[^'\\]|\\.)*')/g;
  const STRING_ONLY = /^("(?:[^"\\]|\\.)*"|'(?:[^'\\]|\\.)*')$/;

  function outsideStrings(code, fn) {
    return String(code)
      .split(STRING_RE)
      .map(function (part) {
        return part == null ? "" : STRING_ONLY.test(part) ? part : fn(part);
      })
      .join("");
  }

  function words(code, map) {
    return outsideStrings(code, function (part) {
      let out = part;
      Object.keys(map).forEach(function (key) {
        out = out.replace(new RegExp("\\b" + key + "\\b", "g"), map[key]);
      });
      return out;
    });
  }

  function cutComment(line, marker) {
    let quote = null;
    for (let i = 0; i < line.length; i++) {
      const ch = line[i];
      if (quote) {
        if (ch === "\\") i++;
        else if (ch === quote) quote = null;
        continue;
      }
      if (ch === '"' || ch === "'") {
        quote = ch;
        continue;
      }
      if (line.slice(i, i + marker.length) === marker) {
        return line.slice(0, i);
      }
    }
    return line;
  }

  function indentOf(line) {
    const match = line.match(/^[ \t]*/);
    let count = 0;
    for (const ch of match[0]) count += ch === "\t" ? 4 : 1;
    return count;
  }

  function argsList(text) {
    const args = [];
    let depth = 0;
    let quote = null;
    let current = "";
    for (let i = 0; i < text.length; i++) {
      const ch = text[i];
      if (quote) {
        current += ch;
        if (ch === "\\") {
          current += text[++i] || "";
        } else if (ch === quote) quote = null;
        continue;
      }
      if (ch === '"' || ch === "'") {
        quote = ch;
        current += ch;
        continue;
      }
      if (ch === "(" || ch === "[" || ch === "{") depth++;
      if (ch === ")" || ch === "]" || ch === "}") depth--;
      if (ch === "," && depth === 0) {
        args.push(current.trim());
        current = "";
        continue;
      }
      current += ch;
    }
    if (current.trim()) args.push(current.trim());
    return args;
  }

  function stripTypes(params) {
    return argsList(params)
      .map(function (param) {
        let clean = param
          .replace(/^\s*(?:const\s+)?(?:final\s+)?(?:let\s+)?/, "")
          .replace(/^\*\s*/, "")
          .replace(/&/, "")
          .replace(/^\s*_\s+/, "")
          .trim();
        // "n: Int", "int n", "char *s", "String[] args"
        if (/^[\w$]+\s*:\s*[\w<>\[\]?]+$/.test(clean)) clean = clean.split(":")[0].trim();
        else if (/^[\w<>\[\]*]+\s+[\w$]+$/.test(clean)) {
          const bits = clean.split(/\s+/);
          const type = bits[0].replace(/\[\]/g, "").replace(/^\*/, "");
          clean = /^(int|float|double|char|bool|boolean|long|short|void|string|String)$/.test(type) ? bits[1] : bits[0];
        }
        return clean.replace(/^\*/, "").replace(/\[\]/g, "").trim();
      })
      .filter(function (param) {
        return param && param !== "void";
      })
      .join(", ");
  }

  /* Python/Lua/Ruby tidak perlu deklarasi variabel, JavaScript strict butuh.
     Ubah "arah = ..." menjadi "var arah = ..." sekali saja per nama.
     Aman untuk ==, +=, a.b =, dan a[i] =. */
  function declare(code, declared) {
    const match = code.match(/^(\s*)([A-Za-z_$][\w$]*)\s*=(?![=>])/);
    if (!match) return code;
    if (declared && declared.has(match[2])) return code;
    if (declared) declared.add(match[2]);
    return code.replace(/^(\s*)([A-Za-z_$][\w$]*)\s*=(?![=>])/, "$1var $2 =");
  }

  function paramNames(params) {
    return argsList(params || "")
      .map(function (param) {
        return param.replace(/^\s*_\s+/, "").split(/[:=]/)[0].trim();
      })
      .filter(function (name) {
        return /^[A-Za-z_$][\w$]*$/.test(name);
      });
  }

  /* Go/Swift/Rust menulis kondisi tanpa kurung: "if x == 1 {".
     JavaScript butuh kurung: "if (x == 1) {". */
  function nativeCondition(line) {
    return line
      .replace(/^(\s*)(\}?\s*else\s+if)\s+(.+?)\s*\{$/, function (all, pad, keyword, cond) {
        return pad + keyword.replace(/\s+/g, " ") + " (" + cond + ") {";
      })
      .replace(/^(\s*)if\s+(.+?)\s*\{$/, "$1if ($2) {")
      .replace(/^(\s*)while\s+(.+?)\s*\{$/, "$1while ($2) {");
  }

  function semicolon(line) {
    const text = line.trim();
    if (!text) return line;
    if (/[;{}]$/.test(text)) return line;
    if (/^\/\//.test(text)) return line;
    if (/\b(else|try|finally)\s*$/.test(text)) return line;
    return line + ";";
  }

  /* ---------------- Python ---------------- */
  function pythonLine(text) {
    let line = words(text, { and: "&&", or: "||", not: "!", True: "true", False: "false", None: "null" });
    line = line.replace(/\bprint\s*\(/g, "console.log(");
    return line;
  }

  function compilePython(source) {
    const out = [];
    const stack = [];
    const declared = new Set();
    const lines = String(source).replace(/\r/g, "").split("\n");

    lines.forEach(function (raw) {
      if (!raw.trim()) {
        out.push("");
        return;
      }
      if (/^\s*#/.test(raw)) {
        out.push("//" + raw.replace(/^\s*#/, ""));
        return;
      }
      const indent = indentOf(raw);
      const code = cutComment(raw, "#");
      if (!code.trim()) {
        out.push("");
        return;
      }
      const text = code.trim();

      while (stack.length && indent <= stack[stack.length - 1]) {
        out.push("}");
        stack.pop();
      }

      let match = text.match(/^def\s+([\w$]+)\s*\((.*)\)\s*:$/);
      if (match) {
        paramNames(match[2]).forEach(function (name) {
          declared.add(name);
        });
        out.push("function " + match[1] + "(" + match[2] + ") {");
        stack.push(indent);
        return;
      }
      match = text.match(/^if\s+(.+)\s*:$/);
      if (match) {
        out.push("if (" + pythonLine(match[1]) + ") {");
        stack.push(indent);
        return;
      }
      match = text.match(/^elif\s+(.+)\s*:$/);
      if (match) {
        out.push("else if (" + pythonLine(match[1]) + ") {");
        stack.push(indent);
        return;
      }
      if (/^else\s*:$/.test(text)) {
        out.push("else {");
        stack.push(indent);
        return;
      }
      match = text.match(/^while\s+(.+)\s*:$/);
      if (match) {
        out.push("while (" + pythonLine(match[1]) + ") {");
        stack.push(indent);
        return;
      }
      match = text.match(/^for\s+([\w$]+)\s+in\s+range\((.*)\)\s*:$/);
      if (match) {
        const args = argsList(match[2]);
        let start = "0";
        let end = "0";
        let step = "1";
        if (args.length === 1) end = args[0];
        else {
          start = args[0] || "0";
          end = args[1] || "0";
          step = args[2] || "1";
        }
        out.push("for (let " + match[1] + " = " + start + "; " + match[1] + " < " + end + "; " + match[1] + " += " + step + ") {");
        declared.add(match[1]);
        stack.push(indent);
        return;
      }
      out.push(semicolon(declare(pythonLine(text), declared)));
    });

    while (stack.length) {
      out.push("}");
      stack.pop();
    }
    return out.join("\n");
  }

  /* ---------------- Lua / Ruby ---------------- */
  function compileEndLanguage(source, kind) {
    const out = [];
    const declared = new Set();
    const lines = String(source).replace(/\r/g, "").split("\n");
    const marker = kind === "lua" ? "--" : "#";

    lines.forEach(function (raw) {
      if (!raw.trim()) {
        out.push("");
        return;
      }
      if (new RegExp("^\\s*" + (kind === "lua" ? "--" : "#")).test(raw)) {
        out.push("//" + raw.replace(/^\s*(--|#)/, ""));
        return;
      }
      let code = cutComment(raw, marker).trim();
      if (!code) return;

      if (/^end\b/.test(code)) {
        out.push("}");
        return;
      }

      if (kind === "lua") {
        let match = code.match(/^if\s+(.+?)\s+then$/);
        if (match) {
          out.push("if (" + luaExpr(match[1]) + ") {");
          return;
        }
        match = code.match(/^elseif\s+(.+?)\s+then$/);
        if (match) {
          out.push("} else if (" + luaExpr(match[1]) + ") {");
          return;
        }
        if (/^else$/.test(code)) {
          out.push("} else {");
          return;
        }
        match = code.match(/^while\s+(.+?)\s+do$/);
        if (match) {
          out.push("while (" + luaExpr(match[1]) + ") {");
          return;
        }
        match = code.match(/^for\s+([\w$]+)\s*=\s*(.+?)\s*,\s*(.+?)(?:\s*,\s*(.+?))?\s+do$/);
        if (match) {
          const step = match[4] || "1";
          const compare = /^-/.test(step) ? ">=" : "<=";
          out.push("for (let " + match[1] + " = " + match[2] + "; " + match[1] + " " + compare + " " + match[3] + "; " + match[1] + " += " + step + ") {");
          declared.add(match[1]);
          return;
        }
        match = code.match(/^(?:local\s+)?function\s+([\w$]+)\s*\((.*)\)$/);
        if (match) {
          paramNames(match[2]).forEach(function (name) {
            declared.add(name);
          });
          out.push("function " + match[1] + "(" + match[2] + ") {");
          return;
        }
        match = code.match(/^local\s+([\w$]+)\s*=\s*(.*)$/);
        if (match) {
          declared.add(match[1]);
          out.push("let " + match[1] + " = " + luaExpr(match[2]) + ";");
          return;
        }
        out.push(semicolon(declare(luaExpr(code), declared)));
        return;
      }

      let match = code.match(/^if\s+(.+)$/);
      if (match) {
        out.push("if (" + rubyExpr(match[1]) + ") {");
        return;
      }
      match = code.match(/^unless\s+(.+)$/);
      if (match) {
        out.push("if (!(" + rubyExpr(match[1]) + ")) {");
        return;
      }
      match = code.match(/^elsif\s+(.+)$/);
      if (match) {
        out.push("} else if (" + rubyExpr(match[1]) + ") {");
        return;
      }
      if (/^else$/.test(code)) {
        out.push("} else {");
        return;
      }
      match = code.match(/^while\s+(.+)$/);
      if (match) {
        out.push("while (" + rubyExpr(match[1]) + ") {");
        return;
      }
      match = code.match(/^def\s+([\w$]+)\s*\((.*)\)$/);
      if (match) {
        paramNames(match[2]).forEach(function (name) {
          declared.add(name);
        });
        out.push("function " + match[1] + "(" + match[2] + ") {");
        return;
      }
      match = code.match(/^(.+?)\.times\s+do(?:\s*\|(\w+)\|)?$/);
      if (match) {
        const counter = match[2] || "__i";
        declared.add(counter);
        out.push("for (let " + counter + " = 0; " + counter + " < " + rubyExpr(match[1]) + "; " + counter + "++) {");
        return;
      }
      out.push(semicolon(declare(rubyExpr(code), declared)));
    });

    return out.join("\n");
  }

  function luaExpr(code) {
    let out = words(code, { and: "&&", or: "||", not: "!", nil: "null", true: "true", false: "false" });
    out = outsideStrings(out, function (part) {
      return part.replace(/~=/g, "!=").replace(/\.\./g, "+");
    });
    out = out.replace(/\bprint\s*\(/g, "console.log(");
    return out;
  }

  function rubyExpr(code) {
    let out = words(code, { and: "&&", or: "||", not: "!", nil: "null", true: "true", false: "false" });
    out = outsideStrings(out, function (part) {
      return part.replace(/\.nil\?/g, " === null");
    });
    out = out.replace(/^\s*puts\s+(.+)$/, "console.log($1)").replace(/^\s*print\s+(.+)$/, "console.log($1)");
    return out;
  }

  /* ---------------- brace languages ---------------- */
  const MAIN_LANGS = ["c", "go", "java", "kotlin", "rust"];

  function compileBraced(source, id) {
    const out = [];
    // Satu baris seperti "for (...) { gerak(); }" dipecah per kurung kurawal,
    // supaya penerjemah per baris bisa membacanya. String tidak disentuh.
    const expanded = outsideStrings(String(source), function (part) {
      return part.replace(/\{/g, "{\n").replace(/\}/g, "\n}\n");
    });
    const lines = expanded.replace(/\r/g, "").split("\n");
    let classWrapped = false;

    lines.forEach(function (raw) {
      let line = raw;
      if (!line.trim()) {
        out.push("");
        return;
      }
      if (id === "c" && /^\s*#/.test(line)) return;
      if (id === "go" && /^\s*(package|import)\b/.test(line)) return;
      if (id === "php") {
        if (/^\s*<\?php/.test(line)) line = line.replace(/<\?php/, "");
        if (/^\s*\?>/.test(line)) return;
      }
      if (id === "rust") line = line.replace(/\bpub\s+/g, "");

      const trimmed = line.trim();

      if (id === "php") {
        line = line.replace(/\$([A-Za-z_]\w*)/g, "$1");
        line = line.replace(/for\s*\(\s*([A-Za-z_]\w*)\s*=/, "for (let $1 =");
      }

      let match;

      if (id === "c") {
        match = line.match(/^\s*(?:const\s+)?(?:unsigned\s+)?(?:int|float|double|char|bool|long|short|void)\s*\*?\s*([\w$]+)\s*\(([^)]*)\)\s*\{$/);
        if (match) {
          out.push("function " + match[1] + "(" + stripTypes(match[2]) + ") {");
          return;
        }
        match = line.match(/^\s*(?:const\s+)?(?:unsigned\s+)?(?:int|float|double|char|bool|long|short)\s*\*?\s*([\w$]+)\s*=\s*(.*)$/);
        if (match) {
          out.push("let " + match[1] + " = " + match[2]);
          return;
        }
        line = line.replace(/for\s*\(\s*int\s+([\w$]+)\s*=/, "for (let $1 =");
        if (/printf\s*\(/.test(line)) {
          match = line.match(/printf\s*\((.*)\)\s*;?$/);
          if (match) {
            const args = argsList(match[1]);
            let value = args[0] || '""';
            if (args.length > 1) value = args.slice(1).join(", ");
            value = value.replace(/\\n/g, "");
            out.push("console.log(" + value + ");");
            return;
          }
        }
        out.push(line);
        return;
      }

      if (id === "go") {
        match = line.match(/^\s*func\s+([\w$]+)\s*\(([^)]*)\)\s*\{$/);
        if (match) {
          out.push("function " + match[1] + "(" + stripTypes(match[2]) + ") {");
          return;
        }
        match = line.match(/^\s*var\s+([\w$]+)\s+[\w<>\[\]]+\s*=\s*(.*)$/);
        if (match) {
          out.push("let " + match[1] + " = " + match[2]);
          return;
        }
        match = line.match(/^\s*([\w$]+)\s*:=\s*(.*)$/);
        if (match) {
          out.push("let " + match[1] + " = " + match[2]);
          return;
        }
        line = line.replace(/for\s+([\w$]+)\s*:=\s*(.+?)\s*\{\s*$/, "for (let $1 = $2) {");
        line = line.replace(/fmt\.Print(?:ln|f)?\s*\(/g, "console.log(");
        out.push(nativeCondition(line));
        return;
      }

      if (id === "java") {
        line = line.replace(/System\.out\.println/g, "console.log");
        if (/^class\s+[\w$]+(?:\s+extends\s+[\w$]+)?\s*\{$/.test(line.trim())) {
          classWrapped = true;
          return;
        }
        match = line.match(/^\s*(?:public\s+|private\s+|protected\s+)?(?:static\s+)?(void|int|String|boolean|double|float|long)\s+([\w$]+)\s*\(([^)]*)\)\s*\{$/);
        if (match) {
          out.push("function " + match[2] + "(" + stripTypes(match[3]) + ") {");
          return;
        }
        match = line.match(/^\s*(?:final\s+)?(?:String|int|double|boolean|float|long|char)\s+([\w$]+)\s*=\s*(.*)$/);
        if (match) {
          out.push("let " + match[1] + " = " + match[2]);
          return;
        }
        line = line.replace(/for\s*\(\s*int\s+([\w$]+)\s*=/, "for (let $1 =");
        out.push(line);
        return;
      }

      if (id === "kotlin") {
        line = line.replace(/println\s*\(/g, "console.log(");
        match = line.match(/^\s*fun\s+([\w$]+)\s*\(([^)]*)\)\s*\{$/);
        if (match) {
          out.push("function " + match[1] + "(" + stripTypes(match[2]) + ") {");
          return;
        }
        match = line.match(/^\s*(?:val|var)\s+([\w$]+)(?:\s*:\s*[\w<>?]+)?\s*=\s*(.*)$/);
        if (match) {
          out.push("let " + match[1] + " = " + match[2]);
          return;
        }
        match = line.match(/^\s*for\s*\(\s*([\w$]+)\s+in\s+0\s+until\s+(.+)\)\s*\{$/);
        if (match) {
          out.push("for (let " + match[1] + " = 0; " + match[1] + " < " + match[2] + "; " + match[1] + "++) {");
          return;
        }
        match = line.match(/^\s*for\s*\(\s*([\w$]+)\s+in\s+(\d+)\s*\.\.\s*([\w$]+)\)\s*\{$/);
        if (match) {
          out.push("for (let " + match[1] + " = " + match[2] + "; " + match[1] + " <= " + match[3] + "; " + match[1] + "++) {");
          return;
        }
        out.push(line.replace(/;\s*$/, ""));
        return;
      }

      if (id === "swift") {
        match = line.match(/^\s*func\s+([\w$]+)\s*\(([^)]*)\)(?:\s*->\s*[\w<>\[\]?]+)?\s*\{$/);
        if (match) {
          out.push("function " + match[1] + "(" + stripTypes(match[2]) + ") {");
          return;
        }
        match = line.match(/^\s*(?:var|let)\s+([\w$]+)(?:\s*:\s*[\w<>\[\]?]+)?\s*=\s*(.*)$/);
        if (match) {
          out.push("let " + match[1] + " = " + match[2]);
          return;
        }
        match = line.match(/^\s*for\s+([\w$]+)\s+in\s+(\d+)\s*\.\.<\s*(.+?)\s*\{$/);
        if (match) {
          out.push("for (let " + match[1] + " = " + match[2] + "; " + match[1] + " < " + match[3] + "; " + match[1] + "++) {");
          return;
        }
        line = line.replace(/(^|[^\w.])print\s*\(/g, "$1console.log(");
        out.push(nativeCondition(line.replace(/;\s*$/, "")));
        return;
      }

      if (id === "rust") {
        line = line.replace(/println!\s*\(/g, "console.log(");
        match = line.match(/^\s*fn\s+([\w$]+)\s*\(([^)]*)\)(?:\s*->\s*[^{]+)?\s*\{$/);
        if (match) {
          out.push("function " + match[1] + "(" + stripTypes(match[2]) + ") {");
          return;
        }
        match = line.match(/^\s*let\s+(?:mut\s+)?([\w$]+)(?:\s*:\s*[^=]+)?\s*=\s*(.*)$/);
        if (match) {
          out.push("let " + match[1] + " = " + match[2]);
          return;
        }
        match = line.match(/^\s*for\s+([\w$]+)\s+in\s+(\d+)\s*\.\.=\s*(.+?)\s*\{$/);
        if (match) {
          out.push("for (let " + match[1] + " = " + match[2] + "; " + match[1] + " <= " + match[3] + "; " + match[1] + "++) {");
          return;
        }
        match = line.match(/^\s*for\s+([\w$]+)\s+in\s+(\d+)\s*\.\.\s*(.+?)\s*\{$/);
        if (match) {
          out.push("for (let " + match[1] + " = " + match[2] + "; " + match[1] + " < " + match[3] + "; " + match[1] + "++) {");
          return;
        }
        out.push(nativeCondition(line));
        return;
      }

      if (id === "php") {
        match = line.match(/^\s*function\s+([\w$]+)\s*\(([^)]*)\)\s*\{$/);
        if (match) {
          out.push("function " + match[1] + "(" + stripTypes(match[2]) + ") {");
          return;
        }
        match = line.match(/^\s*echo\s+(.+?);?$/);
        if (match) {
          out.push("console.log(" + match[1] + ");");
          return;
        }
        match = line.match(/^\s*([A-Za-z_]\w*)\s*=\s*(?![=>])(.*)$/);
        if (match) {
          out.push("var " + match[1] + " = " + match[2]);
          return;
        }
        line = line.replace(/\belseif\s*\(/g, "else if (");
        out.push(line);
        return;
      }

      if (id === "typescript") {
        line = line
          .replace(/([,(]\s*[\w$]+)\s*:\s*[\w<>\[\]|?.]+/g, "$1")
          .replace(/\)\s*:\s*[\w<>\[\]|?.]+\s*(?=\{)/g, ") ")
          .replace(/\b(let|const|var)\s+([\w$]+)\s*:\s*[\w<>\[\]|?.]+\s*=/g, "$1 $2 =")
          .replace(/\bfor\s*\(\s*let\s+([\w$]+)\s*:\s*\w+\s*=/g, "for (let $1 =");
        out.push(line);
        return;
      }

      out.push(line);
    });

    // Buang kurung kurawal penutup milik pembungkus class (Java).
    if (classWrapped) {
      for (let i = out.length - 1; i >= 0; i--) {
        if (!out[i].trim()) continue;
        if (out[i].trim() === "}") out.splice(i, 1);
        break;
      }
    }

    let result = out.join("\n");
    // Pembungkus main dari masing-masing bahasa dipanggil otomatis.
    const hasMain = /function\s+main\s*\(/.test(result);
    const alreadyCalled = /\bmain\s*\(\s*\)\s*;?\s*$/.test(result);
    if (hasMain && !alreadyCalled && MAIN_LANGS.indexOf(id) !== -1) {
      result += "\nmain();";
    }
    return result;
  }

  function compile(source, langId) {
    const text = String(source == null ? "" : source);
    if (langId === "javascript") return text;
    if (langId === "python") return compilePython(text);
    if (langId === "lua" || langId === "ruby") return compileEndLanguage(text, langId);
    if (["c", "go", "java", "kotlin", "swift", "rust", "php", "typescript"].indexOf(langId) !== -1) {
      return compileBraced(text, langId);
    }
    return text;
  }

  root.CQCompiler = { compile: compile };
  if (typeof module !== "undefined" && module.exports) module.exports = root.CQCompiler;
})(typeof window !== "undefined" ? window : globalThis);
