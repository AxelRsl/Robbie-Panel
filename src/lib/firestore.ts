/**
 * Compatibility layer - Re-exports from dataApi
 * 
 * This file previously used Firebase Firestore.
 * Now it re-exports everything from dataApi which uses the Robot's local API.
 */

export {
  Collections,
  getCollection,
  getDocument,
  setDocument,
  addDocument,
  updateDocument,
  deleteDocument,
  subscribeToCollection,
  subscribeToDocument,
  savePersonaConfig,
  saveCompanyInfo,
  saveHomeTile,
  saveProduct,
  saveQAPair,
  saveTourStop,
  saveSchedule,
} from "./dataApi";
