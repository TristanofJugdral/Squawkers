// lovable-skill: expo-backend-api@14. Generated from src/routes/api/public/ by `bun run gen:api`; do not edit.
import { api, setTokenProvider } from "./lovable-api";
import { getAccessToken } from "./api-auth";

export { ApiError } from "./lovable-api";

setTokenProvider(getAccessToken);

// An enum value in a response that this build was not generated with reaches screens as this literal.
export const UNKNOWN_ENUM_VALUE = "__unknown__";

interface EnumShape {
  enum?: unknown[];
  props?: Record<string, EnumShape>;
  items?: EnumShape;
  anyOf?: Record<string, EnumShape>;
}

function _knownEnums(value: unknown, shape: EnumShape): unknown {
  if (shape.enum) return shape.enum.includes(value) ? value : UNKNOWN_ENUM_VALUE;
  if (shape.anyOf) {
    const branch = shape.anyOf[value === null ? "null" : Array.isArray(value) ? "array" : typeof value];
    return branch ? _knownEnums(value, branch) : value;
  }
  if (Array.isArray(value)) {
    const items = shape.items;
    return items ? value.map((item) => _knownEnums(item, items)) : value;
  }
  if (value !== null && typeof value === "object" && shape.props) {
    const record = value as Record<string, unknown>;
    for (const [key, prop] of Object.entries(shape.props)) {
      if (Object.prototype.hasOwnProperty.call(record, key)) record[key] = _knownEnums(record[key], prop);
    }
  }
  return value;
}

export interface BlockAuthorInput {
  id: string;
}
export interface BlockAuthorOutput {
  ok: boolean;
}
export function blockAuthor(input: BlockAuthorInput): Promise<BlockAuthorOutput> {
  const { id, ...rest } = input;
  return api.post<BlockAuthorOutput>(`/api/public/squawks/${encodeURIComponent(String(id))}/block`, rest);
}

export interface CreatePostInput {
  category: "literature" | "mathematics" | "gaming";
  title: string;
  body: string;
  agreed: boolean;
}
export interface CreatePostOutput {
  id: string;
}
export function createPost(input: CreatePostInput): Promise<CreatePostOutput> {
  return api.post<CreatePostOutput>(`/api/public/posts`, input);
}

export interface CreateSquawkInput {
  id: string;
  body: string;
  parentId?: string;
  start?: number;
  end?: number;
}
export interface CreateSquawkOutput {
  id: string;
}
export function createSquawk(input: CreateSquawkInput): Promise<CreateSquawkOutput> {
  const { id, ...rest } = input;
  return api.post<CreateSquawkOutput>(`/api/public/posts/${encodeURIComponent(String(id))}/squawks`, rest);
}

export interface GetMyActivityOutput {
  work: {
    id: string;
    title: string;
    category: "literature" | "mathematics" | "gaming" | "__unknown__";
    squawkCount: number;
    unread: number;
    readers: number;
  }[];
  threads: {
    postId: string;
    postTitle: string;
    lastSquawk: string;
    replies: number;
    unreadReplies: number;
  }[];
  profile: {
    displayName: string;
    showName: boolean;
  };
}
export function getMyActivity(): Promise<GetMyActivityOutput> {
  return api.get<GetMyActivityOutput>(`/api/public/me`).then((data) => _knownEnums(data, {"props":{"work":{"items":{"props":{"category":{"enum":["literature","mathematics","gaming"]}}}}}}) as GetMyActivityOutput);
}

export interface GetPostInput {
  id: string;
}
export interface GetPostOutput {
  id: string;
  category: "literature" | "mathematics" | "gaming" | "__unknown__";
  title: string;
  preview: string;
  authorLabel: string;
  squawkCount: number;
  readers: number;
  createdAt: string;
  source: "squawkers" | "reddit" | "__unknown__";
  hasPdf: boolean;
  body: string;
  sourceUrl: string | null;
  isMine: boolean;
  squawks: {
    id: string;
    parentId: string | null;
    body: string;
    quote: string | null;
    start: number | null;
    end: number | null;
    createdAt: string;
    label: string;
    isPostAuthor: boolean;
    mine: boolean;
  }[];
  redditComments: {
    id: string;
    depth: number;
    body: string;
    score: number;
  }[];
}
export function getPost(input: GetPostInput): Promise<GetPostOutput> {
  const { id, ...rest } = input;
  return api.get<GetPostOutput>(`/api/public/posts/${encodeURIComponent(String(id))}` + "?input=" + encodeURIComponent(JSON.stringify(rest))).then((data) => _knownEnums(data, {"props":{"category":{"enum":["literature","mathematics","gaming"]},"source":{"enum":["squawkers","reddit"]}}}) as GetPostOutput);
}

export interface ListPostsInput {
  category?: "literature" | "mathematics" | "gaming";
}
export interface ListPostsOutput {
  posts: {
    id: string;
    category: "literature" | "mathematics" | "gaming" | "__unknown__";
    title: string;
    preview: string;
    authorLabel: string;
    squawkCount: number;
    readers: number;
    createdAt: string;
    source: "squawkers" | "reddit" | "__unknown__";
    hasPdf: boolean;
  }[];
}
export function listPosts(input: ListPostsInput = {}): Promise<ListPostsOutput> {
  return api.get<ListPostsOutput>(`/api/public/posts` + "?input=" + encodeURIComponent(JSON.stringify(input))).then((data) => _knownEnums(data, {"props":{"posts":{"items":{"props":{"category":{"enum":["literature","mathematics","gaming"]},"source":{"enum":["squawkers","reddit"]}}}}}}) as ListPostsOutput);
}

export interface PingReadersInput {
  id: string;
  viewerId: string;
}
export interface PingReadersOutput {
  readers: number;
}
export function pingReaders(input: PingReadersInput): Promise<PingReadersOutput> {
  const { id, ...rest } = input;
  return api.get<PingReadersOutput>(`/api/public/posts/${encodeURIComponent(String(id))}/readers` + "?input=" + encodeURIComponent(JSON.stringify(rest)));
}

export interface ReportSquawkInput {
  id: string;
  reason: "harassment" | "hate" | "off_topic";
}
export interface ReportSquawkOutput {
  ok: boolean;
}
export function reportSquawk(input: ReportSquawkInput): Promise<ReportSquawkOutput> {
  const { id, ...rest } = input;
  return api.post<ReportSquawkOutput>(`/api/public/squawks/${encodeURIComponent(String(id))}/report`, rest);
}

export interface SaveProfileInput {
  displayName: string;
  showName: boolean;
}
export interface SaveProfileOutput {
  ok: boolean;
}
export function saveProfile(input: SaveProfileInput): Promise<SaveProfileOutput> {
  return api.put<SaveProfileOutput>(`/api/public/me`, input);
}
