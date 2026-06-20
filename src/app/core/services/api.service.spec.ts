import { TestBed } from '@angular/core/testing';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { provideHttpClient, withXhr } from '@angular/common/http';
import { ApiService } from './api.service';

describe('ApiService', () => {
  let service: ApiService;
  let httpMock: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(withXhr()),
        provideHttpClientTesting(),
        ApiService,
      ],
    });

    service = TestBed.inject(ApiService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpMock.verify();
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });

  it('should GET a list of resources', () => {
    const mockUsers = [{ id: 1, name: 'Alice' }, { id: 2, name: 'Bob' }];

    service.list<{ id: number; name: string }>('/users').subscribe((users) => {
      expect(users).toEqual(mockUsers);
      expect(users.length).toBe(2);
    });

    const req = httpMock.expectOne('http://localhost:3000/api/users');
    expect(req.request.method).toBe('GET');
    req.flush(mockUsers);
  });

  it('should GET a single resource by ID', () => {
    const mockUser = { id: 1, name: 'Alice' };

    service.getById<{ id: number; name: string }>('/users', 1).subscribe((user) => {
      expect(user).toEqual(mockUser);
    });

    const req = httpMock.expectOne('http://localhost:3000/api/users/1');
    expect(req.request.method).toBe('GET');
    req.flush(mockUser);
  });

  it('should POST to create a resource', () => {
    const newUser = { name: 'Charlie' };
    const createdUser = { id: 3, name: 'Charlie' };

    service.create('/users', newUser).subscribe((user) => {
      expect(user).toEqual(createdUser);
    });

    const req = httpMock.expectOne('http://localhost:3000/api/users');
    expect(req.request.method).toBe('POST');
    expect(req.request.body).toEqual(newUser);
    req.flush(createdUser);
  });

  it('should PUT to update a resource', () => {
    const update = { name: 'Alice Updated' };

    service.update('/users', 1, update).subscribe();

    const req = httpMock.expectOne('http://localhost:3000/api/users/1');
    expect(req.request.method).toBe('PUT');
    expect(req.request.body).toEqual(update);
    req.flush({});
  });

  it('should DELETE a resource', () => {
    service.delete('/users', 1).subscribe();

    const req = httpMock.expectOne('http://localhost:3000/api/users/1');
    expect(req.request.method).toBe('DELETE');
    req.flush(null);
  });
});
