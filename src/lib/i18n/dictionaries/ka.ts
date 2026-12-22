import { ka as gameTexts } from "@/features/demos/texts/ka";
import { ka as flairCopy } from "@/features/flair/copy/ka";
import messages from "@/messages/ka.json";
import type { MessageDictionary } from "../client-messages";

const dictionary: MessageDictionary = { ...messages, flairCopy, gameTexts };
export default dictionary;
