import { useState } from 'react';
import { useNavigate } from 'react-router-dom';

function SignUp({ nhost }) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const navigate = useNavigate();

  const handleSignUp = async (e) => {
    e.preventDefault();
    const { error } = await nhost.auth.signUp({ email, password });
    if (error) {
      setError(error.message);
    } else {
      navigate('/signin');
    }
  };

  return (
    <div className="flex flex-col items-center p-4 min-h-screen bg-gray-100">
      <h1 className="text-2xl font-bold mb-4">Sign Up for Chatbot</h1>
      <form onSubmit={handleSignUp} className="w-full max-w-md">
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
        <button type="submit" className="w-full p-2 bg-green-500 text-white rounded">Sign Up</button>
      </form>
      <p className="mt-4">
        Already have an account?{' '}
        <button
          onClick={() => navigate('/signin')}
          className="text-blue-500 underline"
        >
          Sign In
        </button>
      </p>
    </div>
  );
}

export default SignUp;