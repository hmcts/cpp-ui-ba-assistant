import { TestBed } from '@angular/core/testing';
import { Observable, Subject, of } from 'rxjs';
import { AccessRefusal, BaApiService } from '../../../core/services/ba-api.service';
import { AppConfig, KbDocMeta } from '../../../shared/model/api.model';
import { ServerSettingsService } from './server-settings.service';

const CONFIG: AppConfig = {
  provider: 'foundry-claude',
  defaults: {
    answerModel: 'a',
    kbOnlyModel: 'k',
    routerModel: 'r',
    maxTokens: 16000,
    maxToolIters: 30
  },
  personas: [
    { id: 'business-analyst', label: 'Business analyst', description: 'ba' },
    { id: 'developer', label: 'Developer', description: 'dev' }
  ],
  defaultPersona: 'business-analyst'
};

describe('ServerSettingsService', () => {
  const create = (
    config: Observable<AppConfig | AccessRefusal | null>,
    docs: Observable<KbDocMeta[]> = of([])
  ) => {
    const api: Partial<BaApiService> = { config: () => config, knowledgeBase: () => docs };
    TestBed.configureTestingModule({ providers: [{ provide: BaApiService, useValue: api }] });
    return TestBed.inject(ServerSettingsService);
  };

  it('is loading until the config arrives', () => {
    const config = new Subject<AppConfig | null>();
    const settings = create(config);
    expect(settings.loaded()).toBe(false);
    expect(settings.personas()).toEqual([]);

    config.next(CONFIG);

    expect(settings.loaded()).toBe(true);
    expect(settings.serverConfig()).toEqual(CONFIG.defaults);
    expect(settings.personas()).toEqual(CONFIG.personas);
    expect(settings.defaultPersona()).toBe('business-analyst');
  });

  it('is loaded but empty when the config could not be loaded', () => {
    const settings = create(of(null));
    expect(settings.loaded()).toBe(true);
    expect(settings.serverConfig()).toBeNull();
    expect(settings.personas()).toEqual([]);
  });

  it('is loaded but empty, with the API\'s message, when the API turned the user away', () => {
    const settings = create(of({ refused: 'Your CPP account is not in a group that may use the BA assistant.' }));
    expect(settings.loaded()).toBe(true);
    expect(settings.config()).toBeNull();
    expect(settings.personas()).toEqual([]);
    expect(settings.refusal()).toBe('Your CPP account is not in a group that may use the BA assistant.');
  });

  it('lists the knowledge-base docs', () => {
    const docs = [{ file: '00-overview-and-ba-guide.md', title: 'Overview', summary: 's' }];
    expect(create(of(CONFIG), of(docs)).docs()).toEqual(docs);
  });

  it("shows a persona's label, or its id when the server no longer offers it", () => {
    const settings = create(of(CONFIG));
    expect(settings.personaLabel('developer')).toBe('Developer');
    expect(settings.personaLabel('retired')).toBe('retired');
    expect(settings.personaLabel(undefined)).toBeUndefined();
  });
});
