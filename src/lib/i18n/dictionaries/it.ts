import { it as gameTexts } from "@/features/demos/texts/it";
import { it as flairCopy } from "@/features/flair/copy/it";
import messages from "@/messages/it.json";
import type { MessageDictionary } from "../client-messages";

const dictionary: MessageDictionary = { ...messages, flairCopy, gameTexts };
export default dictionary;
