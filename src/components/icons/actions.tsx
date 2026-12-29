"use client";

import { createIcon } from "./base";

export const PlusIcon = createIcon("add");
export const PlusCircleIcon = createIcon("add_circle");
/** Regular weight — duotone X draws a soft filled plate behind the mark,
 *  which reads as an unwanted background on modal close buttons. */
export const CloseIcon = createIcon("close");
/** Heavier X for unlabeled close controls (credits modal, etc.). */
export const CloseBoldIcon = createIcon("close");
export const CheckIcon = createIcon("check");
export const SearchIcon = createIcon("search");
export const SearchXIcon = createIcon("search_off");
export const FilterIcon = createIcon("filter_alt");
export const CopyIcon = createIcon("content_copy");
export const TrashIcon = createIcon("delete");
export const EditIcon = createIcon("edit");
export const PencilIcon = EditIcon;
export const SaveIcon = createIcon("save");
export const DownloadIcon = createIcon("download");
export const UploadIcon = createIcon("upload");
export const ShareIcon = createIcon("ios_share");
export const Share2Icon = createIcon("share");
export const SendIcon = createIcon("send");
export const RefreshIcon = createIcon("sync");
export const LogOutIcon = createIcon("logout");
/** Filled square — composer "stop generation" control (was lucide Square). */
export const SquareIcon = createIcon("crop_square");
export const RepeatIcon = createIcon("repeat");

export const MinusIcon = createIcon("remove");
