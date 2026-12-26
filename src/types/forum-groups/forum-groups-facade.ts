import type { ForumGroupData, UpdateForumGroupData, ForumGroupId } from "./forum-groups-model.js";

export type CreateForumGroupFacadeParams = { group: ForumGroupData };
export type UpdateForumGroupFacadeParams = ForumGroupId & { data: UpdateForumGroupData };
