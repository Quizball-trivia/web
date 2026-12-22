import { ar as gameTexts } from "@/features/demos/texts/ar";
import { ar as flairCopy } from "@/features/flair/copy/ar";
import messages from "@/messages/ar.json";
import type { MessageDictionary } from "../client-messages";

const dictionary: MessageDictionary = { ...messages, flairCopy, gameTexts };
export default dictionary;
