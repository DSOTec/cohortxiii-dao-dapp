import { useState, useEffect, useCallback } from "react";
import { useReadContract, useWatchContractEvent } from "wagmi";
import { QUADRATIC_GOVERNANCE_VOTING_CONTRACT_ABI } from "../config/ABI";

const useProposals = () => {
    const [proposals, setProposals] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);

    const contractAddress = import.meta.env.VITE_QUADRATIC_GOVERNANCE_VOTING_CONTRACT;

    // Get proposal count
    const { data: proposalCount, refetch: refetchCount } = useReadContract({
        address: contractAddress,
        abi: QUADRATIC_GOVERNANCE_VOTING_CONTRACT_ABI,
        functionName: "getProposalCount",
        watch: true, // Enable automatic re-fetching
    });

    // Function to fetch a single proposal
    const fetchProposal = useCallback(async (proposalId) => {
        try {
            // This would need to be implemented with useReadContract for each proposal
            // For now, we'll use a placeholder structure
            return {
                id: proposalId,
                description: "",
                recipient: "",
                amount: "0",
                voteCount: 0,
                deadline: 0,
                executed: false,
                isVoted: false,
            };
        } catch (err) {
            console.error(`Error fetching proposal ${proposalId}:`, err);
            return null;
        }
    }, []);

    // Load all proposals on startup
    useEffect(() => {
        const loadProposals = async () => {
            if (!proposalCount) return;

            setLoading(true);
            setError(null);

            try {
                const proposalPromises = [];
                for (let i = 0; i < Number(proposalCount); i++) {
                    proposalPromises.push(fetchProposal(i));
                }

                const loadedProposals = await Promise.all(proposalPromises);
                const validProposals = loadedProposals.filter(p => p !== null);
                
                setProposals(validProposals);
            } catch (err) {
                console.error("Error loading proposals:", err);
                setError("Failed to load proposals");
            } finally {
                setLoading(false);
            }
        };

        loadProposals();
    }, [proposalCount, fetchProposal]);

    // Listen for ProposalCreated events
    useWatchContractEvent({
        address: contractAddress,
        abi: QUADRATIC_GOVERNANCE_VOTING_CONTRACT_ABI,
        eventName: "ProposalCreated",
        onLogs: (logs) => {
            console.log("ProposalCreated event detected:", logs);
            
            logs.forEach((log) => {
                const { proposalId, description, recipient, amount, deadline } = log.args;
                
                const newProposal = {
                    id: Number(proposalId),
                    description,
                    recipient,
                    amount: amount.toString(),
                    voteCount: 0,
                    deadline: Number(deadline),
                    executed: false,
                    isVoted: false,
                };

                setProposals(prev => {
                    // Check if proposal already exists
                    const exists = prev.some(p => p.id === newProposal.id);
                    if (exists) return prev;
                    
                    return [...prev, newProposal];
                });
            });

            // Refetch proposal count to stay in sync
            refetchCount();
        },
    });

    // Listen for Voted events to update vote counts
    useWatchContractEvent({
        address: contractAddress,
        abi: QUADRATIC_GOVERNANCE_VOTING_CONTRACT_ABI,
        eventName: "Voted",
        onLogs: (logs) => {
            console.log("Voted event detected:", logs);
            
            logs.forEach((log) => {
                const { proposalId, weight } = log.args;
                
                setProposals(prev => prev.map(proposal => 
                    proposal.id === Number(proposalId)
                        ? { ...proposal, voteCount: proposal.voteCount + Number(weight) }
                        : proposal
                ));
            });
        },
    });

    // Listen for Executed events
    useWatchContractEvent({
        address: contractAddress,
        abi: QUADRATIC_GOVERNANCE_VOTING_CONTRACT_ABI,
        eventName: "Executed",
        onLogs: (logs) => {
            console.log("Executed event detected:", logs);
            
            logs.forEach((log) => {
                const { proposalId, success } = log.args;
                
                setProposals(prev => prev.map(proposal => 
                    proposal.id === Number(proposalId)
                        ? { ...proposal, executed: success }
                        : proposal
                ));
            });
        },
    });

    const activeProposals = proposals.filter(
        (proposal) => !proposal.executed && proposal.deadline * 1000 > Date.now()
    );

    const inactiveProposals = proposals.filter(
        (proposal) => proposal.executed || proposal.deadline * 1000 < Date.now()
    );

    return {
        proposals,
        activeProposals,
        inactiveProposals,
        loading,
        error,
        refetch: refetchCount,
    };
};

export default useProposals;
