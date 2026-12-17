/// <reference lib="webworker" />
import { runJob, type JobReply, type JobRequest } from './protocol';

const reply = (message: JobReply) => self.postMessage(message);

self.onmessage = (e: MessageEvent<JobRequest>) => {
  reply({ outcome: runJob(e.data, (share) => reply({ share })) });
};
