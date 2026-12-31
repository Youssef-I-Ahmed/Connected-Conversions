import { motion } from './motion-config';

/** iPhones get lighter 3D pictures (switch: iphoneLight). Every browser on an iPhone runs on Safari's engine, so all of them count. Every other phone and the desktop stay as they are. */
export const light = () => motion.iphoneLight && /iP(hone|od)/.test(navigator.userAgent);
