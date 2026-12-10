/** Small builders for the OpenAPI document; they never participate in request validation. */
export type Schema = Record<string, unknown>;
export type Paths = Record<string, Record<string, unknown>>;
export const str = (extra: Schema = {}): Schema => ({ type: "string", ...extra });
export const integer = (extra: Schema = {}): Schema => ({ type: "integer", ...extra });
export const bool: Schema = { type: "boolean" };
export const date = str({ format: "date" });
export const timestamp = str({ format: "date-time" });
export const nullable = (schema: Schema): Schema => ({ ...schema, nullable: true,
  ...(Array.isArray(schema.enum) ? { enum: [...new Set([...schema.enum, null])] } : {}),
});
export const ref = (name: string): Schema => ({ $ref: `#/components/schemas/${name}` });
export const array = (items: Schema, extra: Schema = {}): Schema => ({ type: "array", items, ...extra });
export const object = (properties: Record<string, Schema>, required = Object.keys(properties), extra: Schema = {}): Schema =>
  ({ type: "object", properties, ...(required.length ? { required } : {}), ...extra });
export const enumeration = (...values: string[]): Schema => str({ enum: values });
export const envelope = (name: string, schema: Schema): Schema => object({ [name]: schema });
export const query = (name: string, schema: Schema, description: string, required = false) =>
  ({ name, in: "query", required, description, schema });
export const pathId = (name = "id", positive = true) =>
  ({ name, in: "path", required: true, schema: integer(positive ? { minimum: 1 } : {}), description: "Identificador do recurso." });
export const json = (schema: Schema, example?: unknown) =>
  ({ "application/json": { schema, ...(example === undefined ? {} : { example }) } });
export const body = (schema: Schema, example?: unknown) => ({ required: true, content: json(schema, example) });
export const multipart = (name: string, description: string) => ({ required: true, description,
  content: { "multipart/form-data": { schema: object({ [name]: str({ format: "binary" }) }) } } });
export const ok = (schema: Schema, description = "Operação realizada.", example?: unknown) => ({ description, content: json(schema, example) });
export const empty = { description: "Operação realizada; sem corpo de resposta." };
export function errors(...codes: number[]) {
  const messages: Record<number, string> = {
    400: "Dados inválidos ou regra de negócio rejeitada. A mensagem depende da operação.",
    401: "Bearer ausente/inválido, conta inativa ou credenciais/token recusados.",
    403: "Papel ou vínculo com o atendimento insuficiente.",
    404: "Recurso não encontrado.", 409: "Estado incompatível, sobreposição de horários ou alteração simultânea.",
    413: "Falha no processamento multipart da mídia (inclui limite do Multer).",
    500: "Falha ao carregar os dados do dashboard.", 503: "Armazenamento de mídia não configurado.",
  };
  // Only share examples whose message is identical across the respective handlers.
  const examples: Record<number, string> = { 403: "FORBIDDEN", 413: "Arquivo excede o limite permitido", 503: "Armazenamento de mídia não configurado" };
  return Object.fromEntries(codes.map(code => [String(code), ok(ref("Erro"), messages[code], examples[code] ? { error: examples[code] } : undefined)]));
}
export const bearer = [{ bearerAuth: [] }];
export function operation(tag: string, operationId: string, summary: string, description: string, extra: Record<string, unknown>) {
  return { tags: [tag], operationId, summary, description, security: bearer, ...extra };
}
