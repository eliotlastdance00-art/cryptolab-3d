import type { ComputeEngine } from '@application/index';
import { InlineComputeEngine } from './InlineComputeEngine';
import { WorkerComputeEngine } from './WorkerComputeEngine';

export const createComputeEngine = (): ComputeEngine =>
  typeof Worker === 'undefined' ? new InlineComputeEngine() : new WorkerComputeEngine();
