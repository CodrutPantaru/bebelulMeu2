import { TestBed } from '@angular/core/testing';

import { VaccineService } from './vaccine.service';
import { testAppProviders } from '../testing/test-providers';

describe('VaccineService', () => {
  let service: VaccineService;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [...testAppProviders],
    });
    service = TestBed.inject(VaccineService);
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });
});
