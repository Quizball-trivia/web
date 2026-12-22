import { de as gameTexts } from "@/features/demos/texts/de";
import { de as flairCopy } from "@/features/flair/copy/de";
import messages from "@/messages/de.json";
import type { MessageDictionary } from "../client-messages";

const dictionary: MessageDictionary = { ...messages, flairCopy, gameTexts };
export default dictionary;
