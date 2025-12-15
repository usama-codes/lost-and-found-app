/**
 * Simple admin item query language.
 *
 * Example queries:
 *  - status:found
 *  - status:found AND title~wallet
 *  - (status:claimed OR status:returned) AND location~library
 *
 * Grammar (EBNF):
 *  expr   := term (("OR" | "or") term)*
 *  term   := factor (("AND" | "and") factor)*
 *  factor := CONDITION | "(" expr ")"
 *  CONDITION := IDENT OP VALUE
 *  IDENT := "status" | "title" | "location" | "reporter"
 *  OP    := ":" | "~"
 *  VALUE := QUOTED | WORD
 *
 *  ":" means equality (e.g. status:found)
 *  "~" means "contains" (case-insensitive substring match)
 */

export type FieldName = "status" | "title" | "location" | "reporter";

export type ConditionOp = ":" | "~";

export type QueryAst =
  | {
      type: "Condition";
      field: FieldName;
      op: ConditionOp;
      value: string;
    }
  | {
      type: "BinaryOp";
      op: "AND" | "OR";
      left: QueryAst;
      right: QueryAst;
    };

interface Token {
  type: "IDENT" | "OP" | "WORD" | "LPAREN" | "RPAREN" | "AND" | "OR";
  value?: string;
}

function tokenize(input: string): Token[] {
  const tokens: Token[] = [];
  let i = 0;

  const isWhitespace = (ch: string) => /\s/.test(ch);

  while (i < input.length) {
    const ch = input[i];
    if (isWhitespace(ch)) {
      i++;
      continue;
    }

    if (ch === "(") {
      tokens.push({ type: "LPAREN" });
      i++;
      continue;
    }
    if (ch === ")") {
      tokens.push({ type: "RPAREN" });
      i++;
      continue;
    }
    if (ch === ":" || ch === "~") {
      tokens.push({ type: "OP", value: ch });
      i++;
      continue;
    }

    // Quoted value
    if (ch === '"' || ch === "'") {
      const quote = ch;
      i++;
      let value = "";
      while (i < input.length && input[i] !== quote) {
        value += input[i++];
      }
      if (i >= input.length) {
        throw new Error("Unterminated string literal");
      }
      i++; // skip closing quote
      tokens.push({ type: "WORD", value });
      continue;
    }

    // Ident / AND / OR / word
    let buf = "";
    while (i < input.length && !isWhitespace(input[i]) && !"():~".includes(input[i])) {
      buf += input[i++];
    }
    const lower = buf.toLowerCase();
    if (lower === "and") {
      tokens.push({ type: "AND" });
    } else if (lower === "or") {
      tokens.push({ type: "OR" });
    } else if (["status", "title", "location", "reporter"].includes(lower)) {
      tokens.push({ type: "IDENT", value: lower });
    } else {
      tokens.push({ type: "WORD", value: buf });
    }
  }

  return tokens;
}

export function parseQuery(input: string): QueryAst | null {
  const tokens = tokenize(input);
  let pos = 0;

  function peek(): Token | undefined {
    return tokens[pos];
  }

  function consume(): Token {
    return tokens[pos++]!;
  }

  function parseFactor(): QueryAst {
    const token = peek();
    if (!token) {
      throw new Error("Unexpected end of query");
    }
    if (token.type === "LPAREN") {
      consume();
      const expr = parseExpr();
      const next = consume();
      if (next.type !== "RPAREN") {
        throw new Error("Missing closing parenthesis");
      }
      return expr;
    }
    if (token.type === "IDENT") {
      const fieldToken = consume();
      const opToken = consume();
      if (!opToken || opToken.type !== "OP") {
        throw new Error("Expected ':' or '~' after field name");
      }
      const valueToken = consume();
      if (!valueToken || valueToken.type !== "WORD" || !valueToken.value) {
        throw new Error("Expected value after operator");
      }
      return {
        type: "Condition",
        field: fieldToken.value as FieldName,
        op: opToken.value as ConditionOp,
        value: valueToken.value,
      };
    }
    throw new Error("Expected field name or '('");
  }

  function parseTerm(): QueryAst {
    let node = parseFactor();
    while (peek() && peek()!.type === "AND") {
      consume(); // AND
      const right = parseFactor();
      node = { type: "BinaryOp", op: "AND", left: node, right };
    }
    return node;
  }

  function parseExpr(): QueryAst {
    let node = parseTerm();
    while (peek() && peek()!.type === "OR") {
      consume(); // OR
      const right = parseTerm();
      node = { type: "BinaryOp", op: "OR", left: node, right };
    }
    return node;
  }

  if (tokens.length === 0) {
    return null;
  }

  const ast = parseExpr();
  if (pos < tokens.length) {
    throw new Error("Unexpected extra tokens at end of query");
  }
  return ast;
}

// Runtime matcher over sanitized admin item objects
type AdminItemLike = {
  status?: string;
  title?: string;
  location?: string;
  reporterId?: { email?: string; name?: string } | null;
};

function matchesCondition(item: AdminItemLike, cond: Extract<QueryAst, { type: "Condition" }>): boolean {
  let fieldValue: string | undefined;
  switch (cond.field) {
    case "status":
      fieldValue = item.status;
      break;
    case "title":
      fieldValue = item.title;
      break;
    case "location":
      fieldValue = item.location;
      break;
    case "reporter":
      fieldValue = item.reporterId?.email || item.reporterId?.name || "";
      break;
  }
  if (fieldValue == null) return false;
  if (cond.op === ":") {
    return fieldValue.toLowerCase() === cond.value.toLowerCase();
  }
  // "~" contains
  return fieldValue.toLowerCase().includes(cond.value.toLowerCase());
}

export function matchesQuery(item: AdminItemLike, ast: QueryAst | null): boolean {
  if (!ast) return true;
  if (ast.type === "Condition") {
    return matchesCondition(item, ast);
  }
  if (ast.type === "BinaryOp") {
    const left = matchesQuery(item, ast.left);
    const right = matchesQuery(item, ast.right);
    return ast.op === "AND" ? left && right : left || right;
  }
  return true;
}


