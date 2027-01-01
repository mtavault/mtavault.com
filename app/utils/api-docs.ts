/** The parts of an OpenAPI file that the documentation needs */
export type ApiSchema = {
  $ref?: string;
  type?: string;
  format?: string;
  description?: string;
  example?: unknown;
  nullable?: boolean;
  enum?: string[];
  items?: ApiSchema;
  properties?: Record<string, ApiSchema>;
  required?: string[];
  allOf?: ApiSchema[];
  oneOf?: ApiSchema[];
};

export type ApiSchemas = Record<string, ApiSchema>;

export type ApiParameter = { name: string; in: 'path' | 'query'; required?: boolean; description?: string; schema: ApiSchema };

type ApiOperation = {
  summary: string;
  description?: string;
  tags: string[];
  parameters?: ApiParameter[];
  responses: Record<string, { description: string; content?: Record<string, { schema: ApiSchema }> }>;
};

export type ApiDocument = {
  servers: { url: string }[];
  tags: { name: string; description: string }[];
  paths: Record<string, Record<string, ApiOperation>>;
  components: { schemas: ApiSchemas };
};

export type ApiEndpoint = {
  /** Its place on the page */
  id: string;
  path: string;
  summary: string;
  description?: string;
  tag: string;
  parameters: ApiParameter[];
  /** Has exactly the same options, so they are only listed once */
  sameOptionsAs?: ApiEndpoint;
  answer: ApiSchema;
  errors: { status: string; description: string }[];
};

export type ApiValues = Record<string, string | string[] | boolean | undefined>;

const TAG_ICONS: Record<string, string> = {
  Uploads: 'fas:layer-group',
  Files: 'fas:file-arrow-down',
  Discover: 'fas:house',
  Objects: 'fas:cubes',
  Users: 'fas:users',
  Awards: 'fas:award',
};

export const getTagIcon = (tag: string) => TAG_ICONS[tag] ?? 'fas:code';

const getOptions = ({ parameters }: ApiEndpoint) => parameters.filter((parameter) => parameter.in === 'query');

function toEndpoint(path: string, operation: ApiOperation): ApiEndpoint {
  const { 200: success, ...errors } = operation.responses;

  return {
    id: path.replace(/\W+/g, '-').replace(/^-|-$/g, ''),
    path,
    summary: operation.summary,
    description: operation.description,
    tag: operation.tags[0]!,
    parameters: operation.parameters ?? [],
    answer: Object.values(success?.content ?? {})[0]?.schema ?? {},
    errors: Object.entries(errors).map(([status, { description }]) => ({ status, description })),
  };
}

/** All endpoints by their tag, in the order of the tags */
export function getApiGroups({ tags, paths }: ApiDocument) {
  const endpoints = Object.keys(paths)
    // Not in the order of a language, so names come before the {placeholders}
    .sort((a, b) => (a < b ? -1 : 1))
    .flatMap((path) => Object.values(paths[path]!).map((operation) => toEndpoint(path, operation)));

  const groups = tags.map((tag) => ({ ...tag, icon: getTagIcon(tag.name), endpoints: endpoints.filter((endpoint) => endpoint.tag === tag.name) }));

  const known = new Map<string, ApiEndpoint>();

  for (const endpoint of groups.flatMap((group) => group.endpoints)) {
    const options = getOptions(endpoint);
    // A short list is quicker to read than a link
    if (options.length < 4) continue;

    const key = JSON.stringify(options);
    endpoint.sameOptionsAs = known.get(key);
    if (!endpoint.sameOptionsAs) known.set(key, endpoint);
  }

  return groups;
}

/** Follows the reference to a schema, and keeps what is written next to it */
export function resolveSchema(schema: ApiSchema, schemas: ApiSchemas): ApiSchema {
  const ref = schema.$ref ?? schema.allOf?.[0]?.$ref;
  if (!ref) return schema;

  const { $ref, allOf, ...own } = schema;

  return { ...schemas[ref.split('/').pop()!], ...own };
}

/** What a value has inside, also for lists */
export function getFields(schema: ApiSchema, schemas: ApiSchemas) {
  const resolved = resolveSchema(schema, schemas);
  const { properties = {}, required = [] } = resolved.items ? resolveSchema(resolved.items, schemas) : resolved;

  return Object.entries(properties).map(([name, field]) => ({ name, schema: resolveSchema(field, schemas), isOptional: !required.includes(name) }));
}

/** The kinds of a value that depends on the type of the upload, like "Map details" */
export const getKinds = ({ oneOf = [] }: ApiSchema) =>
  oneOf.map((schema) => {
    const words =
      schema.$ref
        ?.split('/')
        .pop()
        ?.split(/(?=[A-Z])/) ?? [];

    return { name: words.join(' ').replace(/ \w/g, (letter) => letter.toLowerCase()), schema };
  });

function getBaseType(schema: ApiSchema): string {
  if (schema.format === 'binary') return 'file';

  if (schema.format === 'date-time') return 'date';

  if (schema.items) return schema.items.type ? `list of ${getBaseType(schema.items)}s` : 'list';

  return schema.type ?? 'object';
}

export const getTypeLabel = (schema: ApiSchema) => (schema.nullable ? `${getBaseType(schema)} or null` : getBaseType(schema));

export function getExample(source: ApiSchema, schemas: ApiSchemas): unknown {
  const schema = resolveSchema(source, schemas);
  if (schema.example !== undefined) return schema.example;

  if (schema.oneOf) return getExample(schema.oneOf[0]!, schemas);

  if (schema.items) return [getExample(schema.items, schemas)];

  if (schema.properties) {
    const fields = getFields(schema, schemas)
      // These belong to another type of upload than the rest of the example
      .filter(({ schema: field, isOptional }) => !isOptional || field.example !== undefined || field.oneOf);

    return Object.fromEntries(fields.map(({ name, schema: field }) => [name, getExample(field, schemas)]));
  }

  return schema.enum?.[0] ?? null;
}

/** The required values, filled with the examples */
export const getExampleValues = ({ parameters }: ApiEndpoint): ApiValues =>
  Object.fromEntries(parameters.filter(({ required }) => required).map(({ name, schema }) => [name, String(schema.example ?? '')]));

export function getRequestUrl(baseUrl: string, { path, parameters }: ApiEndpoint, values: ApiValues) {
  const query = new URLSearchParams();

  for (const { name, in: place } of parameters) {
    if (place !== 'query') continue;

    for (const value of [values[name]].flat()) {
      if (value) query.append(name, String(value).trim());
    }
  }

  const address = path.replace(/{(\w+)}/g, (_, name) => encodeURIComponent(String(values[name] ?? '').trim()));
  // Commas are fine as they are, and easier to read
  const search = query.toString().replaceAll('%2C', ',');

  return baseUrl + address + (search && `?${search}`);
}

export const codeLanguages = [
  { value: 'lua', label: 'MTA Lua' },
  { value: 'js', label: 'JavaScript' },
  { value: 'curl', label: 'cURL' },
] as const;

export type CodeLanguage = (typeof codeLanguages)[number]['value'];

function getLuaReader({ items, type, format }: ApiSchema) {
  if (format === 'binary') return 'local content = body';

  // fromJSON returns every entry of a list on its own
  if (items) return 'local data = { fromJSON(body) }';

  return type === 'number' ? 'local data = tonumber(body)' : 'local data = fromJSON(body)';
}

export function getRequestCode(language: CodeLanguage, url: string, answer: ApiSchema) {
  const isFile = answer.format === 'binary';

  if (language === 'curl') return isFile ? `curl -o model.dff "${url}"` : `curl "${url}"`;

  if (language === 'js') return [`const response = await fetch('${url}');`, isFile ? 'const content = await response.arrayBuffer();' : 'const data = await response.json();'].join('\n');

  return [`fetchRemote("${url}", {}, function(body, info)`, '    if not info.success then return end', '', `    ${getLuaReader(answer)}`, 'end)'].join('\n');
}

export type CodeToken = { text: string; type?: 'comment' | 'key' | 'string' | 'number' | 'keyword' };

const TOKEN = /("(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*')(\s*:)?|(--.*)|\b(true|false|null|nil|local|function|if|not|then|return|end|for|in|do|and|or|const|await)\b|\b\d+(?:\.\d+)?\b/g;
/** Coloring more than this makes the page slow */
const MAX_COLORED = 30_000;

/** Splits code into its colored parts, which is enough for short examples */
export function getCodeTokens(code: string): CodeToken[] {
  if (code.length > MAX_COLORED) return [{ text: code }];

  const tokens: CodeToken[] = [];
  let position = 0;

  for (const match of code.matchAll(TOKEN)) {
    const [text, string, colon, comment, keyword] = match;
    if (match.index > position) tokens.push({ text: code.slice(position, match.index) });
    position = match.index + text.length;

    if (string) tokens.push({ text: string, type: colon ? 'key' : 'string' }, { text: colon ?? '' });
    else if (comment) tokens.push({ text, type: 'comment' });
    else tokens.push({ text, type: keyword ? 'keyword' : 'number' });
  }

  tokens.push({ text: code.slice(position) });

  return tokens.filter(({ text }) => text);
}
