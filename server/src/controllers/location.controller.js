import { locationDirectoryService } from '../services/locationDirectory.service.js';
import { AppError } from '../utils/AppError.js';
import { sendSuccess } from '../utils/apiResponse.js';

export async function listStates(_req, res) {
  const states = await locationDirectoryService.getStates();
  return sendSuccess(res, { data: { states } });
}

export async function listDistricts(req, res) {
  const districts = await locationDirectoryService.getDistricts(req.query.stateCode);
  return sendSuccess(res, { data: { districts } });
}

export async function listSubdistricts(req, res) {
  const subdistricts = await locationDirectoryService.getSubdistricts(req.query.districtCode);
  return sendSuccess(res, { data: { subdistricts } });
}

export async function listVillages(req, res) {
  const villages = await locationDirectoryService.getVillages(req.query.subdistrictCode, req.query.search);
  return sendSuccess(res, { data: { villages } });
}

export async function getVillageByCode(req, res) {
  const village = await locationDirectoryService.getVillageByCode(req.params.villageCode);
  if (!village) {
    throw new AppError(404, 'VILLAGE_NOT_FOUND', `Official LGD village ${req.params.villageCode} was not found.`);
  }
  return sendSuccess(res, { data: { village } });
}
