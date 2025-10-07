import React, { useState, useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';

const allAssessmentReports = {
  'Identity online (Entra)': [
    'Users Report',
    'Security Groups Report',
    'M365 Groups Report',
    'Devices Report',
    'Contact Report',
    'Azure AD Connect Configuration Report',
    'Enterprise Apps Report',
    'MFA Report',
    'Conditional Access Policies Report',
    'Password Expiration Policy Report',
    'App Registration Expiration Policy Report',
  ],
  'Exchange online': [
    'Exchange Org Structure',
    'M365 Groups',
    'Journaling Rules',
    'SPF, DKIM, DMARC',
    'No. of Users',
    'Total mailbox count',
    'Type of mailboxes',
    'Public folder details',
    'Public folder mailboxes',
    'Mailbox permissions',
    'Mailbox delegation',
    'Litigation / Compliance hold',
    'Mailbox size',
    'Archive mailbox usage',
    'Distribution Groups and membership',
    'Mail Enabled Security group',
    'Email delivery restrictions for groups and mailboxes',
    'Group delegations',
    'Group moderation settings',
    'Mail Contacts',
    'Meeting room list',
    'Meeting room configurations',
    'Resource mailbox booking / calendar processing configuration',
    'SMTP addresses',
    'Email Forwarding (internal/external)',
    'Mailbox Auto reply',
    'Mail tips assigned to mailboxes',
    'Mailboxes hidden from GAL',
    'Mailbox rules',
    'Transport rules',
  ],
  'Share Point online': [
    'Site Collections Usage Report',
    'Site collections Ownership Report',
    'Checked out documents report',
    'WSP/App Catalog report',
    'Sharepoint Site User/Group high level Permission report',
    'Managed Metadata Termstore Report',
    'Content Search Query rules',
    'Custom Solution Report',
    'Custom Features Report',
    'Custom Event Receiver Information Report',
    'Lists with workflows',
    'Checked Out Files Report',
    'List Views Approaching Recommended Thresholds Report',
    'Lists without a major version limit',
    'Lookup Column Information Report',
    'Custom Master Pages and Page Layouts Report',
    'Custom Web Part Pages Report',
    'Deprecated Site Template Report',
    'Orphaned Users (disabled in Active Directory)',
    'Documents/list items with custom permissions',
    'Sites unchanged in the last 6 months',
    'Site Collections enabled with Site Collection App Catalog',
    'Site Collections with custom SPFx Apps',
    'Forms Report',
    'Tenant level PowerAutomate Flows Report',
    'Tenant level PowerApps Report',
    'Office 365 Groups usage and Expiration report',
    'Teams usage report',
    'SPO Tenant Config Data',
  ],
  'OneDrive for Business': [
    'Detailed Onedrive Usage report',
    'Unlicensed Onedrive user report',
    'Onedrive Configuration report',
  ],
  'Teams & Enterprise Voice': [
    'Teams users List',
    'Teams Enterprise Voice users List',
    'Unassigned Numbers',
    'List of Teams',
    'Teams Data size and Storage Reports',
    'Teams Owners list',
    'Ownerless Teams',
    'Teams Members list',
    'Auto Attendants',
    'Call Queues',
    'Resource Accounts',
    'App Permission Policies',
    'Teams Policies',
    'Meeting Policies',
    'Calling Policies',
    'Call Hold Policies',
    'Call Park Policies',
    'Caller ID Policies',
    'Emergency Policies',
    'Voice Routing Policies',
    'Voicemail policies',
    'Dial Plans',
    'Voice Routes',
    'Online Voice gateways',
    'Network Regions',
    'Network Locations',
    'Trusted IP Addressess',
    'Teams Devices',
  ],
  'Cloud file shares': [
    'File Share Permissions Report',
    'File Share Size Report',
    'File Share Age Report',
    'Duplicate File Report',
  ],
};

const AssessmentOperationsDashboard = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const userEmail = sessionStorage.getItem('userEmail');
  const [assessments, setAssessments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedAssessment, setSelectedAssessment] = useState(null);
  const [reportJobs, setReportJobs] = useState([]);
  const [downloadUrls, setDownloadUrls] = useState({});

  // Effect for initializing page and fetching historical assessments
  useEffect(() => {
    if (!userEmail) {
      navigate('/login');
      return;
    }

    const queryParams = new URLSearchParams(location.search);
    const jobIdsParam = queryParams.get('jobIds');
    if (jobIdsParam) {
      const jobIds = jobIdsParam.split(',');
      const reportNames = queryParams.get('reportNames')?.split(',') || [];
      const assessmentTypes = queryParams.get('assessmentTypes')?.split(',') || [];
      const storageAccountName = decodeURIComponent(queryParams.get('storageAccountName') || '');
      const containerNames = queryParams.get('containerName')?.split(',') || [];

      const newJobs = jobIds.map((jobId, i) => ({
        jobId,
        reportName: decodeURIComponent(reportNames[i] || ''),
        assessmentType: decodeURIComponent(assessmentTypes[i] || ''),
        status: 'In Progress',
        date: new Date().toLocaleString(),
        output: null,
        storageAccountName: storageAccountName,
        containerName: decodeURIComponent(containerNames[i] || ''),
      }));

      setReportJobs((prevJobs) => {
        const uniqueNewJobs = newJobs.filter(
          (newJob) => !prevJobs.some((prevJob) => prevJob.jobId === newJob.jobId)
        );
        return [...prevJobs, ...uniqueNewJobs];
      });

      if (assessmentTypes.length > 0) {
        setSelectedAssessment(decodeURIComponent(assessmentTypes[0]));
      }
       // Clear query params after processing
       navigate(location.pathname, { replace: true });
    }

    const fetchAssessments = async () => {
      try {
        const response = await fetch(`http://127.0.0.1:3001/users/assessments/${userEmail}`);
        if (response.ok) {
          const data = await response.json();
          setAssessments(data.assessments || []);
        } else {
          console.error('Failed to fetch assessments:', response.statusText);
        }
      } catch (error) {
        console.error('Error fetching assessments:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchAssessments();
  }, [userEmail, navigate, location.search]);

  // Effect for polling active jobs
  useEffect(() => {
    const intervals = {};

    const saveFinalReportStatus = async (job) => {
      try {
        await fetch('http://127.0.0.1:3001/api/save-report', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            email: userEmail,
            assessmentType: job.assessmentType,
            reportName: job.reportName,
            status: job.status,
            date: job.date,
            output: job.output,
            storageAccountName: job.storageAccountName,
            containerName: job.containerName,
          }),
        });
      } catch (error) {
        console.error('Failed to save report status:', error);
      }
    };

    reportJobs.forEach((job) => {
      if (!['Completed', 'Failed', 'Stopped', 'Suspended'].includes(job.status)) {
        intervals[job.jobId] = setInterval(async () => {
          try {
            const response = await fetch(`http://127.0.0.1:3001/api/report-status/${job.jobId}`);
            if (!response.ok) throw new Error(`Server responded with ${response.status}`);
            
            const data = await response.json();
            const terminalStatuses = ['Completed', 'Failed', 'Stopped', 'Suspended'];
            const isTerminal = terminalStatuses.includes(data.status);

            const updatedJob = {
              ...job,
              status: isTerminal ? data.status : 'In Progress',
              output: data.output || job.output,
              date: new Date().toLocaleString(),
            };

            setReportJobs((prevJobs) =>
              prevJobs.map((p) => (p.jobId === job.jobId ? updatedJob : p))
            );

            if (isTerminal) {
              clearInterval(intervals[job.jobId]);
              await saveFinalReportStatus(updatedJob);
            }
          } catch (error) {
            console.error(`Error polling for job ${job.jobId}:`, error);
            clearInterval(intervals[job.jobId]);
          }
        }, 5000);
      }
    });

    return () => {
      Object.values(intervals).forEach(clearInterval);
    };
  }, [reportJobs, userEmail]);

  // Effect for generating download links for any completed job (active or historical)
  useEffect(() => {
    // Normalize data from both sources (active jobs and historical assessments)
    const completedJobs = reportJobs.filter(j => j.status === 'Completed');
    const completedAssessments = assessments.map(a => ({
        ...a,
        assessmentType: a.type // Normalize `type` to `assessmentType`
    })).filter(a => a.status === 'Completed');

    const allCompleted = [...completedJobs, ...completedAssessments];

    allCompleted.forEach(async (job) => {
      const jobKey = `${job.assessmentType}-${job.reportName}`;
      if (downloadUrls[jobKey] || !job.output) return;

      const blobNameMatch = job.output.match(/[a-zA-Z0-9_.-]+\.csv/);
      const blobName = blobNameMatch ? blobNameMatch[0] : null;

      if (blobName && job.storageAccountName && job.containerName) {
        try {
          const response = await fetch('http://127.0.0.1:3001/api/get-download-link', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              storageAccountName: job.storageAccountName,
              containerName: job.containerName,
              blobName: blobName,
            }),
          });
          if (response.ok) {
            const { downloadUrl } = await response.json();
            setDownloadUrls(prev => ({ ...prev, [jobKey]: downloadUrl }));
          } else {
            console.error(`Failed to get download link for ${job.reportName}`);
          }
        } catch (error) {
          console.error(`Error getting download link for ${job.reportName}:`, error);
        }
      }
    });
  }, [reportJobs, assessments, downloadUrls]);


  const getReportStatus = (assessmentType, reportName) => {
    const jobKey = `${assessmentType}-${reportName}`;
    const activeJob = reportJobs.find(j => j.assessmentType === assessmentType && j.reportName === reportName);
    if (activeJob) return { ...activeJob, jobKey };

    const historicalReport = assessments
      .filter(a => a.type === assessmentType && a.reportName === reportName)
      .sort((a, b) => new Date(b.date) - new Date(a.date))[0];
    
    if (historicalReport) {
        return { 
            ...historicalReport, 
            assessmentType: historicalReport.type, // Normalize property
            status: historicalReport.status, 
            date: new Date(historicalReport.date).toLocaleString(), 
            jobKey 
        };
    }

    return { status: 'Not Initiated', date: '-', jobKey };
  };

  const getStatusBadgeClass = (status) => {
    switch (status) {
      case 'In Progress': return 'bg-warning text-dark';
      case 'Completed': return 'bg-success';
      case 'Failed': return 'bg-danger';
      default: return 'bg-secondary';
    }
  };

  if (loading) {
    return <div className="container mt-5 text-center">Loading assessments...</div>;
  }

  const userName = userEmail ? userEmail.split('@')[0] : 'Guest';

  return (
    <div className="container-fluid p-4" style={{ minHeight: '100vh', overflowY: 'auto' }}>
      <div className="d-flex justify-content-between align-items-center mb-3">
        <h1 className="h3 m-0">Assessment Operations Dashboard</h1>
        <button className="btn btn-primary" onClick={() => navigate('/configuration')}>
          Go to Configuration
        </button>
      </div>
      <h2 className="text-center mb-4" style={{ color: '#003366' }}>Welcome, {userName}!</h2>
      <div className="row">
        <div className="col-md-4">
          <div className="card">
            <div className="card-header">Assessment Types</div>
            <div className="list-group list-group-flush" style={{ maxHeight: '400px', overflowY: 'auto' }}>
              {Object.keys(allAssessmentReports).map((type) => (
                <button
                  key={type}
                  className={`list-group-item list-group-item-action ${
                    selectedAssessment === type ? 'active' : ''
                  }`}
                  onClick={() => setSelectedAssessment(type)}
                >
                  {type}
                </button>
              ))}
            </div>
          </div>
        </div>
        <div className="col-md-8">
          {selectedAssessment && (
            <div className="card">
              <div className="card-header">{selectedAssessment} Reports</div>
              <div className="card-body" style={{ maxHeight: '800px', overflowY: 'auto' }}>
                <table className="table table-striped">
                  <thead>
                    <tr>
                      <th scope="col">Report Name</th>
                      <th scope="col">Status</th>
                      <th scope="col">Execution Date</th>
                      <th scope="col">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {(allAssessmentReports[selectedAssessment] || []).map((reportName) => {
                      const { jobKey, status, date, output } = getReportStatus(selectedAssessment, reportName);
                      const downloadUrl = downloadUrls[jobKey];
                      const isCompleted = status === 'Completed';
                      const isFailed = status === 'Failed';
                      const isRunning = status === 'In Progress';

                      return (
                        <tr key={reportName}>
                          <td>{reportName}</td>
                          <td>
                            <span className={`badge ${getStatusBadgeClass(status)}`}>
                              {status}
                            </span>
                          </td>
                          <td>{date}</td>
                          <td>
                            {isCompleted && downloadUrl && (
                              <a href={downloadUrl} className="btn btn-sm btn-primary" download>Download</a>
                            )}
                            {isCompleted && !downloadUrl && (
                              <button className="btn btn-sm btn-primary" disabled>Processing...</button>
                            )}
                            {isFailed && (
                              <button className="btn btn-sm btn-danger" onClick={() => alert(`Error Details:\n${output || 'No output available'}`)}>
                                View Error
                              </button>
                            )}
                            {isRunning && (
                              <button className="btn btn-sm btn-secondary" disabled>Running...</button>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default AssessmentOperationsDashboard;
