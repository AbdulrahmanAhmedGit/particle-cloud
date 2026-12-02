export const REPO_URL = 'https://github.com/AbdulrahmanAhmedGit/particle-cloud';

export const LEGAL_META = {
  licenseTitle: 'Particle Cloud Source-Available Software License',
  version: '1.0',
  status: 'Version 1.0 · Source-Available',
  copyrightLine: 'Copyright (c) 2026 Abdulrahman Al-Adgham',
  licensingEmail: 'licensing@abdulrahman-aladgham.dev',
  generalEmail: 'contact@abdulrahman-aladgham.dev',
  authoritativeLanguage: 'English',
  pythonPackageLicense: 'LicenseRef-Particle-Cloud-Source-Available-1.0 AND MIT',
};

export interface LicenseCategorySpec {
  id: 'personal' | 'educational' | 'nonprofit' | 'commercial' | 'saas' | 'ai';
  permissionType: 'free' | 'prior_written_permission' | 'paid_prior_written';
  requiresWrittenAuth: boolean;
  requiresPaidLicense: boolean;
}

export const LICENSE_CATEGORIES: LicenseCategorySpec[] = [
  {
    id: 'personal',
    permissionType: 'free',
    requiresWrittenAuth: false,
    requiresPaidLicense: false,
  },
  {
    id: 'educational',
    permissionType: 'prior_written_permission',
    requiresWrittenAuth: true,
    requiresPaidLicense: false,
  },
  {
    id: 'nonprofit',
    permissionType: 'prior_written_permission',
    requiresWrittenAuth: true,
    requiresPaidLicense: false,
  },
  {
    id: 'commercial',
    permissionType: 'paid_prior_written',
    requiresWrittenAuth: true,
    requiresPaidLicense: true,
  },
  {
    id: 'saas',
    permissionType: 'paid_prior_written',
    requiresWrittenAuth: true,
    requiresPaidLicense: true,
  },
  {
    id: 'ai',
    permissionType: 'prior_written_permission',
    requiresWrittenAuth: true,
    requiresPaidLicense: false,
  },
];

export const GIFENC_NOTICE_TEXT = `The MIT License (MIT)

Copyright (c) 2017 Matt DesLauriers

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.`;
