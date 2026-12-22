import { el as gameTexts } from "@/features/demos/texts/el";
import { el as flairCopy } from "@/features/flair/copy/el";
import messages from "@/messages/el.json";
import type { MessageDictionary } from "../client-messages";

const dictionary: MessageDictionary = { ...messages, flairCopy, gameTexts };
export default dictionary;
