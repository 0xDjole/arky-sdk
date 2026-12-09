import { createAdmin, createClient } from 'arky-sdk';
import type {
  Actor,
  CreateMediaParams,
  FindMediaParams,
  LocalizedText,
  Media,
  MediaContent,
  MediaContentType,
  MediaType,
  MediaTypeName,
  PrivateMediaContent,
  UpdateMediaParams,
} from 'arky-sdk';

type Assert<T extends true> = T;
type Equal<A, B> = (<T>() => T extends A ? 1 : 2) extends <T>() => T extends B ? 1 : 2 ? true : false;
type Missing<T, K extends PropertyKey> = K extends keyof T ? false : true;

const filters: FindMediaParams = { tenant_id: '3f8b6d21-c7a4-4e09-9d15-7b2e0a4c6f18', query: 'invoice', type: 'pdf', sort_field: 'file_name', sort_direction: 'asc', cursor: null, limit: 1 };
declare const admin: ReturnType<typeof createAdmin>;
declare const storefront: ReturnType<typeof createClient>;
const page: Promise<{ items: Media[]; cursor: string | null }> = admin.media.find(filters);
const references: Promise<Media[]> = storefront.media.find({ tenant_id: filters.tenant_id, ids: ['second', 'first'] });
void [page, references];

export type MediaDiscoveryContracts = [
  Assert<Equal<FindMediaParams['sort_field'], 'file_name' | 'created_at' | 'updated_at' | undefined>>,
  Assert<Equal<FindMediaParams['type'], 'image' | 'video' | 'audio' | 'pdf' | undefined>>,
  Assert<Missing<FindMediaParams, 'mime_type'>>,
  Assert<Missing<FindMediaParams, 'visibility'>>,
  Assert<Equal<keyof Parameters<typeof storefront.media.find>[0], 'tenant_id' | 'ids'>>,
  Assert<Missing<typeof storefront.media, 'findByIds'>>,
  Assert<Equal<MediaContent['type'], 'image' | 'video' | 'audio' | 'pdf'>>,
  Assert<Equal<FindMediaParams['type'], MediaContentType | undefined>>,
  Assert<Missing<typeof admin.media, 'createLarge' | 'limits'>>,
  Assert<Equal<Extract<MediaContent, { type: 'pdf' }>['original']['url'], string | null>>,
  Assert<Equal<Extract<MediaContent, { type: 'audio' }>['format'], 'mp3' | 'wav'>>,
  Assert<Equal<Extract<MediaContent, { type: 'audio' }>['original']['url'], string | null>>,
  Assert<Equal<Media['type'], MediaType>>,
  Assert<Equal<MediaType, { type: 'public'; generation_id: string; alt: LocalizedText; content: MediaContent } | { type: 'private'; content: PrivateMediaContent }>>,
  Assert<Equal<MediaTypeName, 'public' | 'private'>>,
  Assert<Equal<Media['tenant_id'], string>>,
  Assert<Missing<Media, 'visibility' | 'alt' | 'generation_id' | 'content'>>,
  Assert<Equal<Extract<MediaType, { type: 'public' }>['alt'], LocalizedText>>,
  Assert<Equal<PrivateMediaContent['type'], 'image' | 'video' | 'audio' | 'pdf' | 'binary'>>,
  Assert<Equal<Extract<PrivateMediaContent, { type: 'binary' }>, { type: 'binary'; mime_type: string; original: { size_bytes: number; sha256: string } }>>,
  Assert<Equal<UpdateMediaParams['alt'], LocalizedText>>,
  Assert<Equal<CreateMediaParams['type'], MediaTypeName>>,
  Assert<Missing<CreateMediaParams, 'visibility'>>,
  Assert<Missing<typeof admin, 'network'>>,
  Assert<Equal<Awaited<ReturnType<typeof admin.media.get>>, Media>>,
];
