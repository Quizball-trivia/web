import { pt as gameTexts } from "@/features/demos/texts/pt";
import { pt as flairCopy } from "@/features/flair/copy/pt";
import messages from "@/messages/pt.json";
import type { MessageDictionary } from "../client-messages";

const dictionary: MessageDictionary = { ...messages, flairCopy, gameTexts };
export default dictionary;
