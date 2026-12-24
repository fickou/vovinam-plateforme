import { createMockServices, type Scenario } from './mock';

let scenario: Scenario = 'normal';
export const getScenario = () => scenario;
export const setScenario = (s: Scenario) => { scenario = s; };

const source = import.meta.env.VITE_DATA_SOURCE ?? 'mock';
if (source !== 'mock') throw new Error(`Source de données non disponible : ${source}`);

export const services = createMockServices(getScenario);
