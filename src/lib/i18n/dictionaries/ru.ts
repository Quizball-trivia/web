import { ru as gameTexts } from "@/features/demos/texts/ru";
import { ru as flairCopy } from "@/features/flair/copy/ru";
import messages from "@/messages/ru.json";
import type { MessageDictionary } from "../client-messages";

const dictionary: MessageDictionary = { ...messages, flairCopy, gameTexts };
export default dictionary;
