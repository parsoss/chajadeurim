import { z } from "zod";

const postKindSchema = z.enum(["lost", "found"]);
export const postStatusSchema = z.enum(["open", "resolved"]);
const categoryIdSchema = z
  .string()
  .trim()
  .min(1, "카테고리를 선택해 주세요.")
  .max(32)
  .regex(/^[a-z0-9-]+$/, "카테고리를 확인해 주세요.");

const postIdSchema = z.uuid("게시글 정보를 확인해 주세요.");

const localDateTimeSchema = z
  .string()
  .trim()
  .regex(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/, "날짜와 시간을 입력해 주세요.")
  .refine(
    (value) => Number.isFinite(new Date(`${value}:00+09:00`).getTime()),
    "날짜와 시간을 확인해 주세요.",
  );

const optionalCoordinate = (minimum: number, maximum: number) =>
  z.preprocess(
    (value) => (value === "" || value === null ? undefined : value),
    z.coerce.number().min(minimum).max(maximum).optional(),
  );

export const createPostFormSchema = z
  .object({
    kind: postKindSchema,
    categoryId: categoryIdSchema,
    title: z
      .string()
      .trim()
      .min(1, "제목을 입력해 주세요.")
      .max(100, "제목은 100자 이하여야 합니다."),
    description: z
      .string()
      .trim()
      .min(1, "물건의 특징과 상황을 입력해 주세요.")
      .max(5000, "설명은 5000자 이하여야 합니다."),
    locationName: z
      .string()
      .trim()
      .min(1, "장소를 입력해 주세요.")
      .max(100, "장소는 100자 이하여야 합니다."),
    happenedAt: z.union([localDateTimeSchema, z.literal("")]),
    happenedAtUnknown: z
      .literal("on")
      .optional()
      .transform((value) => value === "on"),
    latitude: optionalCoordinate(-90, 90),
    longitude: optionalCoordinate(-180, 180),
  })
  .refine(
    (value) =>
      (value.latitude === undefined) === (value.longitude === undefined),
    { message: "위치를 다시 선택해 주세요.", path: ["locationName"] },
  )
  .refine((value) => value.happenedAtUnknown || value.happenedAt !== "", {
    message: "날짜와 시간을 입력해 주세요.",
    path: ["happenedAt"],
  });

export const updatePostFormSchema = createPostFormSchema.safeExtend({
  postId: postIdSchema,
  status: postStatusSchema,
});

export { postIdSchema };

export type CreatePostFormState = {
  status: "idle" | "success" | "error";
  message?: string;
  errors?: Record<string, string[] | undefined>;
  postId?: string;
};

export const initialCreatePostState: CreatePostFormState = { status: "idle" };

export function localDateTimeToIso(value: string): string {
  return new Date(`${value}:00+09:00`).toISOString();
}
