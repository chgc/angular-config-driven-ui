import { TestBed } from '@angular/core/testing';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { provideHttpClient, withXhr } from '@angular/common/http';
import { ConfigService } from './config.service';
import { DisplayConfig } from '../models/config.model';

describe('ConfigService', () => {
  let service: ConfigService;
  let httpMock: HttpTestingController;

  const mockConfig: DisplayConfig = {
    title: 'Test Dashboard',
    sections: [
      {
        type: 'form',
        title: 'Test Form',
        fields: [
          { key: 'name', label: 'Name', type: 'text', validators: { required: true } },
        ],
      },
    ],
  };

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(withXhr()),
        provideHttpClientTesting(),
        ConfigService,
      ],
    });

    service = TestBed.inject(ConfigService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpMock.verify();
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });

  it('should load config and expose it via signal', () => {
    service.loadConfig('/test-config.json');

    const req = httpMock.expectOne('/test-config.json');
    expect(req.request.method).toBe('GET');
    req.flush(mockConfig);

    expect(service.config()).toEqual(mockConfig);
    expect(service.loading()).toBeFalse();
    expect(service.error()).toBeNull();
  });

  it('should handle HTTP errors gracefully', () => {
    service.loadConfig('/bad-config.json');

    const req = httpMock.expectOne('/bad-config.json');
    req.flush('Not found', { status: 404, statusText: 'Not Found' });

    expect(service.config()).toBeNull();
    expect(service.loading()).toBeFalse();
    expect(service.error()).toContain('Failed to load config');
  });

  it('should set loading state correctly', () => {
    service.loadConfig('/test-config.json');

    expect(service.loading()).toBeTrue();

    const req = httpMock.expectOne('/test-config.json');
    req.flush(mockConfig);

    expect(service.loading()).toBeFalse();
  });
});
