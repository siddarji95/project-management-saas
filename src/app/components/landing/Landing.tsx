import { signInWithGitHub } from '../../actions';
import Brand from '../shared/Brand';

export default function Landing() {
	return (
		<div className="landing" role="main">
			<div className="landing-nav">
				<Brand />
			</div>
			<div className="landing-content">
				<div className="eyebrow">PROJECT MANAGEMENT</div>
				<h1>Keep your projects moving</h1>
				<p>Organize your work in projects, track tasks on a board, and see what needs attention.</p>
				<form action={signInWithGitHub}>
					<button className="button primary large">Continue with GitHub</button>
				</form>
				<div className="landing-note">Sign in to access your workspaces.</div>
			</div>
			<div className="landing-art" aria-hidden="true">
				<div className="art-header">
					<span className="art-icon">P</span> Project workspace
				</div>
				<div className="art-title">Project board</div>
				<div className="art-board">
					<div>
						<small>TO DO</small>
						<div className="art-card">Plan upcoming work<b>Task</b></div>
						<div className="art-card">Review requirements<b>Task</b></div>
					</div>
					<div>
						<small>IN PROGRESS</small>
						<div className="art-card">Update project board<b>Task</b></div>
					</div>
					<div>
						<small>DONE</small>
						<div className="art-card">Create project<b>Task</b></div>
					</div>
				</div>
			</div>
		</div>
	);
}
