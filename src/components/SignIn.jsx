import { useState } from 'react';
import { useNavigate } from 'react-router-dom';

function SignIn({ nhost }) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const navigate = useNavigate();

  const handleSignIn = async (e) => {
    e.preventDefault();
    const { error } = await nhost.auth.signIn({ email, password });
    if (error) {
      setError(error.message);
      if (error.message.includes('Invalid credentials') || error.message.includes('User not found')) {
        navigate('/signup');
      }
    } else {
      navigate('/chat');
    }
  };

  return (
    <div className="flex flex-col items-center p-4 min-h-screen bg-gray-100">
      <h1 className="text-2xl font-bold mb-4">Sign In to Chatbot</h1>
      <form onSubmit={handleSignIn} className="w-full max-w-md">
        <div className="mb-4">
          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="Email"
            className="w-full p-2 border rounded"
          />
        </div>
        <div className="mb-4">
          <input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Password"
            className="w-full p-2 border rounded"
          />
        </div>
        {error && <p className="text-red-500 mb-4">{error}</p>}
        <button type="submit" className="w-full p-2 bg-blue-500 text-white rounded">Sign In</button>
      </form>
      <p className="mt-4">
        Don't have an account?{' '}
        <button
          onClick={() => navigate('/signup')}
          className="text-blue-500 underline"
        >
          Sign Up
        </button>
      </p>
    </div>
  );
}

export default SignIn;