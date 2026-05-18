import { TestBed } from '@angular/core/testing';

import { StorageService } from './storage.service';
import { testAppProviders } from '../testing/test-providers';

describe('StorageService', () => {
  let service: StorageService;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [...testAppProviders],
    });
    service = TestBed.inject(StorageService);
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });
});
