import { tr as gameTexts } from "@/features/demos/texts/tr";
import { tr as flairCopy } from "@/features/flair/copy/tr";
import messages from "@/messages/tr.json";
import type { MessageDictionary } from "../client-messages";

const dictionary: MessageDictionary = { ...messages, flairCopy, gameTexts };
export default dictionary;
