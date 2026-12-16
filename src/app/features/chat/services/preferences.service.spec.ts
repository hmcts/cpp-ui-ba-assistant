import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { PersonaOption } from '../../../shared/model/api.model';
import { DEPTH_STORAGE_KEY, PERSONA_STORAGE_KEY, PreferencesService } from './preferences.service';
import { ServerSettingsService } from './server-settings.service';

const BA: PersonaOption = { id: 'business-analyst', label: 'Business analyst', description: 'ba' };
const DEV: PersonaOption = { id: 'developer', label: 'Developer', description: 'dev' };

describe('PreferencesService', () => {
  const personas = signal<PersonaOption[]>([]);
  const defaultPersona = signal<string | undefined>(undefined);

  const create = (): PreferencesService => {
    const settings: Partial<ServerSettingsService> = {
      personas: personas.asReadonly(),
      defaultPersona: defaultPersona.asReadonly()
    };
    TestBed.configureTestingModule({
      providers: [{ provide: ServerSettingsService, useValue: settings }]
    });
    return TestBed.inject(PreferencesService);
  };

  beforeEach(() => {
    localStorage.clear();
    personas.set([BA, DEV]);
    defaultPersona.set(BA.id);
  });

  describe('persona', () => {
    it("is the server's default until the user picks one", () => {
      const prefs = create();
      expect(prefs.persona()).toBe('business-analyst');
      expect(prefs.personaOption()).toEqual(BA);
    });

    it("is the user's pick, remembered on this device", () => {
      create().setPersona('developer');
      expect(localStorage.getItem(PERSONA_STORAGE_KEY)).toBe('developer');

      TestBed.resetTestingModule();
      expect(create().persona()).toBe('developer');
    });

    it('falls back to the default when the server no longer offers the remembered pick', () => {
      localStorage.setItem(PERSONA_STORAGE_KEY, 'retired-persona');
      expect(create().persona()).toBe('business-analyst');
    });

    it('falls back to the first persona when the server names no default', () => {
      defaultPersona.set(undefined);
      personas.set([DEV, BA]);
      expect(create().persona()).toBe('developer');
    });

    it('is empty while the config loads, or when the server offers no personas', () => {
      personas.set([]);
      const prefs = create();
      expect(prefs.persona()).toBe('');

      personas.set([BA]);
      expect(prefs.persona()).toBe('business-analyst');
    });
  });

  describe('depth', () => {
    it('is standard by default', () => {
      expect(create().depth()).toBe('standard');
    });

    it("is the user's pick, remembered on this device", () => {
      create().setDepth('deep');
      expect(localStorage.getItem(DEPTH_STORAGE_KEY)).toBe('deep');

      TestBed.resetTestingModule();
      expect(create().depth()).toBe('deep');
    });

    it('ignores a remembered value that is not a depth', () => {
      localStorage.setItem(DEPTH_STORAGE_KEY, 'bottomless');
      expect(create().depth()).toBe('standard');
    });
  });
});
