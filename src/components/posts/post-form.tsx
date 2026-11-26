"use client";

import {
  useActionState,
  useEffect,
  useRef,
  useState,
  type ChangeEvent,
} from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { LoaderCircle, TriangleAlert } from "lucide-react";
import {
  createPost,
  discardNewPost,
  updatePost,
  uploadPostImage,
} from "@/app/posts/actions";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { LocationPicker } from "@/components/posts/location-picker";
import { PostKindIcon } from "@/components/posts/post-kind-icon";
import {
  readPhotoMetadata,
  toLocalDateTimeInput,
} from "@/lib/posts/photo-metadata";
import { preparePostImage } from "@/lib/posts/image-compression";
import type { PostCategory, PostItem, PostKind } from "@/lib/posts/types";
import { initialCreatePostState } from "@/lib/posts/validation";

const MAX_IMAGE_COUNT = 5;
const MAX_IMAGE_SIZE = 8 * 1024 * 1024;
const ALLOWED_IMAGE_TYPES = new Set(["image/jpeg", "image/png", "image/webp"]);

function ErrorText({ errors, id }: { errors?: string[]; id: string }) {
  if (!errors?.length) return null;
  return (
    <p id={id} className="mt-2 text-xs text-destructive">
      {errors[0]}
    </p>
  );
}

export function PostForm({
  categories,
  initialKind = "lost",
  post,
  mapApiKey,
}: {
  categories: PostCategory[];
  initialKind?: PostKind;
  post?: PostItem;
  mapApiKey?: string;
}) {
  const router = useRouter();
  const editing = Boolean(post);
  const [state, formAction, pending] = useActionState(
    editing ? updatePost : createPost,
    initialCreatePostState,
  );
  const kind = post?.kind ?? initialKind;
  const [happenedAt, setHappenedAt] = useState(
    post?.happenedAt ? toCampusLocalDateTime(post.happenedAt) : "",
  );
  const [happenedAtUnknown, setHappenedAtUnknown] = useState(
    post?.happenedAt === null,
  );
  const [photoLocation, setPhotoLocation] = useState<{
    latitude: number;
    longitude: number;
    revision: number;
  }>();
  const [photoMetadataMessage, setPhotoMetadataMessage] = useState("");
  const [imageError, setImageError] = useState("");
  const [uploading, setUploading] = useState(false);
  const selectedImages = useRef<File[]>([]);
  const handledSubmission = useRef<string | null>(null);
  const metadataRequest = useRef(0);
  const happenedAtEdited = useRef(Boolean(post));

  useEffect(() => {
    if (state.status !== "success" || !state.postId) return;
    if (handledSubmission.current === state.postId) return;
    handledSubmission.current = state.postId;

    let active = true;
    const finishSubmission = async () => {
      setUploading(true);
      setImageError("");
      try {
        for (const image of selectedImages.current) {
          const prepared = await preparePostImage(image);
          const imageData = new FormData();
          imageData.set("postId", state.postId!);
          imageData.set("image", prepared);
          const result = await uploadPostImage(imageData);
          if (result.status === "error") {
            throw new Error(result.message);
          }
        }
        router.push(`/posts/${state.postId}`);
        router.refresh();
      } catch (error) {
        if (!editing) await discardNewPost(state.postId!);
        if (!active) return;
        handledSubmission.current = null;
        setUploading(false);
        setImageError(
          error instanceof Error && error.message
            ? error.message
            : "사진을 업로드하지 못했습니다. 다시 시도해 주세요.",
        );
      }
    };

    void finishSubmission();
    return () => {
      active = false;
    };
  }, [editing, router, state]);

  async function handleImagesChange(event: ChangeEvent<HTMLInputElement>) {
    const files = Array.from(event.currentTarget.files ?? []);
    const request = ++metadataRequest.current;
    const remainingCount = MAX_IMAGE_COUNT - (post?.images.length ?? 0);
    const validationError =
      files.length > remainingCount
        ? `사진은 최대 ${MAX_IMAGE_COUNT}장까지 등록할 수 있습니다.`
        : files.some((file) => file.size > MAX_IMAGE_SIZE)
          ? "사진 한 장의 크기는 8MB 이하여야 합니다."
          : files.some((file) => !ALLOWED_IMAGE_TYPES.has(file.type))
            ? "JPEG, PNG 또는 WebP 이미지만 등록할 수 있습니다."
            : "";
    setImageError(validationError);
    selectedImages.current = validationError ? [] : files;
    if (validationError) {
      event.currentTarget.value = "";
      setPhotoMetadataMessage("");
      return;
    }
    if (!files.length) {
      setPhotoMetadataMessage("");
      return;
    }

    if (editing) return;

    setPhotoMetadataMessage("사진의 위치 정보를 확인하는 중입니다.");
    const metadata = await readPhotoMetadata(files).catch(() => null);
    if (request !== metadataRequest.current) return;
    if (!metadata) {
      setPhotoMetadataMessage(
        "사진 정보를 읽지 못했습니다. 장소를 직접 선택해 주세요.",
      );
      return;
    }

    const { latitude, longitude, capturedAt } = metadata;
    const hasLocation = latitude !== null && longitude !== null;
    if (latitude !== null && longitude !== null) {
      setPhotoLocation((current) => ({
        latitude,
        longitude,
        revision: (current?.revision ?? 0) + 1,
      }));
    }
    if (capturedAt && !happenedAtEdited.current) {
      setHappenedAt(toLocalDateTimeInput(capturedAt));
      setHappenedAtUnknown(false);
    }

    if (hasLocation && capturedAt) {
      setPhotoMetadataMessage("사진에서 위치와 촬영 시간을 불러왔습니다.");
    } else if (hasLocation) {
      setPhotoMetadataMessage("사진에서 위치 정보를 불러왔습니다.");
    } else if (capturedAt) {
      setPhotoMetadataMessage(
        "사진에서 촬영 시간을 불러왔습니다. 위치 정보는 없어 장소를 직접 선택해 주세요.",
      );
    } else {
      setPhotoMetadataMessage(
        "사진에 위치 정보가 없습니다. 장소를 직접 선택해 주세요.",
      );
    }
  }

  const busy = pending || uploading;
  const formMessage = imageError || state.message;

  return (
    <form action={formAction} className="post-form" noValidate>
      {post ? <input type="hidden" name="postId" value={post.id} /> : null}
      {post ? (
        <input
          type="hidden"
          name="existingImageCount"
          value={post.images.length}
        />
      ) : null}
      {formMessage ? (
        <Alert
          variant="destructive"
          role="alert"
          className="rounded-xl border-0 bg-red-50 p-4"
        >
          <TriangleAlert className="size-4" aria-hidden="true" />
          <AlertDescription>{formMessage}</AlertDescription>
        </Alert>
      ) : null}

      <fieldset disabled={busy} className="space-y-7">
        <legend className="sr-only">게시글 정보</legend>

        <div>
          <p id="kind-label" className="post-form-label">
            게시글 종류
          </p>
          <div
            className="mt-3 grid grid-cols-2 gap-3"
            role="radiogroup"
            aria-labelledby="kind-label"
          >
            <label className="post-kind-option">
              <input
                type="radio"
                name="kind"
                value="lost"
                defaultChecked={kind === "lost"}
              />
              <PostKindIcon kind="lost" />
              <strong>찾아요</strong>
            </label>
            <label className="post-kind-option">
              <input
                type="radio"
                name="kind"
                value="found"
                defaultChecked={kind === "found"}
              />
              <PostKindIcon kind="found" />
              <strong>찾았어요</strong>
            </label>
          </div>
          <ErrorText errors={state.errors?.kind} id="kind-error" />
        </div>

        <div>
          <Label htmlFor="categoryId" className="post-form-label">
            카테고리
          </Label>
          <select
            id="categoryId"
            name="categoryId"
            defaultValue={post?.category.id ?? ""}
            required
            aria-invalid={Boolean(state.errors?.categoryId?.length)}
            aria-describedby={
              state.errors?.categoryId?.length ? "category-error" : undefined
            }
            className="post-select"
          >
            <option value="" disabled>
              물건 종류를 선택해 주세요
            </option>
            {categories.map((category) => (
              <option key={category.id} value={category.id}>
                {category.name}
              </option>
            ))}
          </select>
          <ErrorText errors={state.errors?.categoryId} id="category-error" />
        </div>

        <div>
          <Label htmlFor="title" className="post-form-label">
            제목
          </Label>
          <Input
            id="title"
            name="title"
            required
            maxLength={100}
            defaultValue={post?.title}
            placeholder="어떤 물건인지 한눈에 알 수 있게 적어 주세요"
            className="post-input"
            aria-invalid={Boolean(state.errors?.title?.length)}
            aria-describedby={
              state.errors?.title?.length ? "title-error" : undefined
            }
          />
          <ErrorText errors={state.errors?.title} id="title-error" />
        </div>

        <div>
          <Label htmlFor="description" className="post-form-label">
            자세한 설명
          </Label>
          <textarea
            id="description"
            name="description"
            required
            maxLength={5000}
            rows={7}
            defaultValue={post?.description}
            placeholder="색상, 브랜드, 특징과 당시 상황을 자세히 적어 주세요"
            className="post-textarea"
            aria-invalid={Boolean(state.errors?.description?.length)}
            aria-describedby={
              state.errors?.description?.length
                ? "description-error"
                : undefined
            }
          />
          <ErrorText
            errors={state.errors?.description}
            id="description-error"
          />
        </div>

        <div className="grid gap-6 sm:grid-cols-2">
          <div>
            <Label htmlFor="locationName" className="post-form-label">
              장소
            </Label>
            <LocationPicker
              apiKey={mapApiKey}
              initialName={post?.locationName}
              initialLatitude={post?.latitude}
              initialLongitude={post?.longitude}
              photoLocation={photoLocation}
              invalid={Boolean(state.errors?.locationName?.length)}
            />
            <ErrorText
              errors={state.errors?.locationName}
              id="location-error"
            />
          </div>
          <div>
            <Label htmlFor="happenedAt" className="post-form-label">
              날짜와 시간
            </Label>
            <Input
              id="happenedAt"
              name="happenedAt"
              type="datetime-local"
              value={happenedAt}
              onChange={(event) => {
                happenedAtEdited.current = true;
                setHappenedAt(event.target.value);
              }}
              required={!happenedAtUnknown}
              disabled={happenedAtUnknown}
              className="post-input"
              aria-invalid={Boolean(state.errors?.happenedAt?.length)}
              aria-describedby={
                state.errors?.happenedAt?.length ? "date-error" : undefined
              }
            />
            {happenedAtUnknown ? (
              <input type="hidden" name="happenedAt" value="" />
            ) : null}
            <label className="post-unknown-time">
              <input
                type="checkbox"
                name="happenedAtUnknown"
                checked={happenedAtUnknown}
                onChange={(event) => {
                  happenedAtEdited.current = true;
                  setHappenedAtUnknown(event.target.checked);
                }}
              />
              발생 시각 모름
            </label>
            <ErrorText errors={state.errors?.happenedAt} id="date-error" />
          </div>
        </div>

        {post ? (
          <div>
            <Label htmlFor="status" className="post-form-label">
              진행 상태
            </Label>
            <select
              id="status"
              name="status"
              defaultValue={post.status}
              className="post-select w-full"
              aria-invalid={Boolean(state.errors?.status?.length)}
              aria-describedby={
                state.errors?.status?.length ? "status-error" : undefined
              }
            >
              <option value="open">진행 중</option>
              <option value="resolved">완료</option>
            </select>
            <ErrorText errors={state.errors?.status} id="status-error" />
          </div>
        ) : null}

        <div>
          <Label htmlFor="images" className="post-form-label">
            사진
          </Label>
          <Input
            id="images"
            type="file"
            accept="image/jpeg,image/png,image/webp"
            multiple
            onChange={handleImagesChange}
            className="post-input post-file-input"
            aria-invalid={Boolean(imageError)}
            aria-describedby="images-hint"
          />
          <p id="images-hint" className="mt-2 text-xs text-muted-foreground">
            JPEG, PNG, WebP 파일을 최대 5장까지 등록할 수 있으며 한 장당 8MB
            이하만 가능합니다.
          </p>
          {photoMetadataMessage ? (
            <p
              className="mt-2 text-xs text-muted-foreground"
              aria-live="polite"
            >
              {photoMetadataMessage}
            </p>
          ) : null}
          <ErrorText
            errors={imageError ? [imageError] : undefined}
            id="images-error"
          />
        </div>

        <div className="flex flex-col-reverse gap-3 pt-1 sm:flex-row sm:justify-end">
          <Link
            href={post ? `/posts/${post.id}` : "/posts"}
            className="inline-flex h-12 items-center justify-center rounded-xl px-6 text-sm font-medium text-muted-foreground hover:bg-muted"
          >
            취소
          </Link>
          <Button
            type="submit"
            className="h-12 rounded-xl px-7"
            disabled={busy}
          >
            {busy ? (
              <LoaderCircle
                className="size-4 animate-spin"
                aria-hidden="true"
              />
            ) : null}
            {busy
              ? uploading
                ? "사진 올리는 중"
                : editing
                  ? "저장하는 중"
                  : "등록하는 중"
              : editing
                ? "변경 사항 저장"
                : "게시글 등록하기"}
          </Button>
        </div>
      </fieldset>
    </form>
  );
}

function toCampusLocalDateTime(value: string): string {
  const campusOffset = 9 * 60 * 60 * 1000;
  return new Date(new Date(value).getTime() + campusOffset)
    .toISOString()
    .slice(0, 16);
}
