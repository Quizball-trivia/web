import { id as gameTexts } from "@/features/demos/texts/id";
import { id as flairCopy } from "@/features/flair/copy/id";
import messages from "@/messages/id.json";
import type { MessageDictionary } from "../client-messages";

const dictionary: MessageDictionary = { ...messages, flairCopy, gameTexts };
export default dictionary;
