import { useState, useEffect } from "react";
import { ethers } from "ethers";
import axios from "axios";
import {
  createAppKit,
  useAppKitAccount,
  useAppKitProvider,
} from "@reown/appkit/react";
import { Ethers5Adapter } from "@reown/appkit-adapter-ethers5";
import { polygonAmoy } from "@reown/appkit/networks";
import contractABI from "./contract/contractABI.json";

// 🔗 Initialize Reown once
const projectId = "bdefa7434399804c975190786353d2ff";

createAppKit({
  adapters: [new Ethers5Adapter()],
  networks: [polygonAmoy],
  projectId,
  defaultNetwork: polygonAmoy,
  metadata: {
    name: "Voting DApp",
    description: "Polygon + IPFS Voting App",
    url: "https://example.com",
    icons: ["https://example.com/logo.png"],
  },
});

// 🧩 Your deployed contract address
const contractAddress = "0x81c06d035a31926a828B69D322fD623a70dB79Aa";

// NOTE: Pinata JWT and SDK should NOT be used in the browser.
// The project includes a server-side `/upload` endpoint (see `server.js`) that
// forwards file uploads to Pinata using the secret JWT. The frontend should
// send the file to that endpoint instead of initializing the Pinata SDK here.

function App() {
  const { address, isConnected } = useAppKitAccount();
  const { walletProvider } = useAppKitProvider("eip155");

  const [contract, setContract] = useState();
  const [candidates, setCandidates] = useState([]);
  const [newCandidate, setNewCandidate] = useState({ name: "", file: null });
  const [loading, setLoading] = useState(false);
  const [mounted, setMounted] = useState(false);

  // ✅ Wait until mount (Reown UI hydration fix)
  useEffect(() => setMounted(true), []);

  

  // ✅ Load contract when walletProvider becomes available
  useEffect(() => {
    const loadContract = async () => {
      if (!walletProvider) return;
      const provider = new ethers.providers.Web3Provider(walletProvider);
      const signer = provider.getSigner();
      const instance = new ethers.Contract(contractAddress, contractABI, signer);
      setContract(instance);
      console.log("✅ Contract loaded:", instance.address);
    };
    loadContract();
  }, [walletProvider,address]);

  useEffect(() => {
  const check = async () => {
    if (!contract) return;
    console.log("Frontend contract address:", contract.address);
    console.log("Election Active from frontend:", await contract.electionActive());
    console.log("Candidate Count:", (await contract.candidateCount()).toString());
  };
  check();
}, [contract]);


  // ✅ Fetch all candidates
  const getCandidates = async () => {
    if (!contract) return alert("Contract not ready yet");
    const list = await contract.getAllCandidates();
    const formatted = list.map((c) => ({
      id: c.id.toString(),
      name: c.name,
      ipfsHash: c.ipfsHash,
      voteCount: c.voteCount.toString(),
    }));
    setCandidates(formatted);
  };

  // ✅ Upload file (via server-side proxy to Pinata)
  const uploadToPinata = async (file) => {
    if (!file) throw new Error("No file selected");
    const formData = new FormData();
    formData.append("file", file);
    const res = await axios.post("http://localhost:3000/upload", formData, {
      headers: { "Content-Type": "multipart/form-data" },
    });
    // server.js responds with { IpfsHash: ... }
    return res.data.IpfsHash;
  };

  // ✅ Add candidate to blockchain
  const addCandidate = async () => {
    if (!newCandidate.name || !newCandidate.file)
      return alert("All fields required");
    if (!contract) {
      alert("Contract not ready — please connect wallet first");
      return;
    }

    setLoading(true); 
    try {
      const ipfsHash = await uploadToPinata(newCandidate.file);
      const tx = await contract.addCandidate(newCandidate.name, ipfsHash);
      await tx.wait();
      console.log(ipfsHash);
      setNewCandidate({ name: "", file: null });
      await getCandidates();
    } catch (err) {
      console.error("❌ Error adding candidate:", err);
      alert("Error adding candidate: " + err.message);
    } finally {
      setLoading(false);
    }
  };

  // ✅ Vote function
  const vote = async (id) => {
    if (!contract) return alert("Contract not ready");
    setLoading(true);
    try {
      const tx = await contract.vote(id);
      await tx.wait();
      await getCandidates();
    } catch (err) {
      console.error("❌ Voting failed:", err);
      alert("Voting failed: " + err.message);
    } finally {
      setLoading(false);
    }
  };

  // ✅ UI
  return (
    <div className="p-6 max-w-3xl mx-auto text-center">
      <h1 className="text-3xl font-bold mb-6">🗳️ Voting DApp</h1>

      {mounted && <appkit-button></appkit-button>}

      {!isConnected ? (
        <p>Please connect your wallet using Reown button above.</p>
      ) : (
        <>
          <p className="mb-4 text-sm text-gray-600">
            Connected as <strong>{address}</strong>
          </p>

          {/* Add Candidate (Admin only) */}
          <div className="border p-4 rounded-xl mb-6">
            <h2 className="text-xl mb-3 font-semibold">Add Candidate</h2>
            <input
              type="text"
              placeholder="Candidate Name"
              className="border p-2 m-2 rounded"
              value={newCandidate.name}
              onChange={(e) =>
                setNewCandidate({ ...newCandidate, name: e.target.value })
              }
            />
            <input
              type="file"
              className="border p-2 m-2 rounded"
              onChange={(e) =>
                setNewCandidate({
                  ...newCandidate,
                  file: e.target.files[0],
                })
              }
            />
            <button
              onClick={addCandidate}
              className="bg-blue-600 text-white px-4 py-2 rounded"
              disabled={loading}
            >
              {loading ? "Uploading..." : "Add Candidate"}
            </button>
          </div>

          {/* Load Candidates */}
          <button
            onClick={getCandidates}
            className="bg-green-600 text-white px-4 py-2 rounded mb-4"
          >
            Load Candidates
          </button>

          {/* Candidate List */}
          <div className="grid gap-4">
            {candidates.length === 0 ? (
              <p>No candidates yet. Click "Load Candidates".</p>
            ) : (
              candidates.map((c) => (
                <div key={c.id} className="border p-4 rounded-xl">
                  <p>
                    <strong>ID:</strong> {c.id}
                  </p>
                  <p>
                    <strong>Name:</strong> {c.name}
                  </p>
                  <p>
                    <strong>Votes:</strong> {c.voteCount}
                  </p>
                  <img
                    src={`https://salmon-hollow-angelfish-145.mypinata.cloud/ipfs/${c.ipfsHash}`}
                    alt={c.name}
                    className="mx-auto my-2 rounded w-32 h-32 object-cover"
                  />
                  <button
                    onClick={() => vote(Number(c.id))}
                    className="bg-purple-600 text-white px-4 py-1 rounded"
                    disabled={loading}
                  >
                    Vote
                  </button>
                </div>
              ))
            )}
          </div>
        </>
      )}
    </div>
  );
}

export default App;
