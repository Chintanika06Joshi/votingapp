import axios from "axios";

const PINATA_API_KEY = "b580012532d1534fe797";
const PINATA_SECRET_API_KEY = "9d5be29e642b2b4ce551f9eb3765c017bdb308566882c401ab123e719e54e278";

// Upload file (image) to Pinata
export const uploadToPinata = async (file) => {
  const url = `https://api.pinata.cloud/pinning/pinFileToIPFS`;
  let data = new FormData();
  data.append("file", file);

  const res = await axios.post(url, data, {
    maxBodyLength: "Infinity",
    headers: {
      "Content-Type": `multipart/form-data;`,
      pinata_api_key: PINATA_API_KEY,
      pinata_secret_api_key: PINATA_SECRET_API_KEY,
    },
  });

  return `ipfs://${res.data.IpfsHash}`;
};

// Upload JSON metadata (for candidate info)
export const uploadJSONToPinata = async (json) => {
  const url = `https://api.pinata.cloud/pinning/pinJSONToIPFS`;
  const res = await axios.post(url, json, {
    headers: {
      pinata_api_key: PINATA_API_KEY,
      pinata_secret_api_key: PINATA_SECRET_API_KEY,
    },
  });

  return `ipfs://${res.data.IpfsHash}`;
};
